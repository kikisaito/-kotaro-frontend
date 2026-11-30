import "server-only";
import type { OperationSpec } from "@/contract/types";
import { clearSessionCookieHeader, readCookie, SESSION_COOKIE, verifySessionCookie } from "../session/cookie";
import type { Session, SessionUser } from "../session/store";
import { BodyTooLarge, mediaType, readBody } from "./body";
import { csrfOk } from "./csrf";
import type { BffDeps } from "./deps";
import { logRequest } from "./log";
import { filterQuery, matchOperation } from "./match";
import { problem, requestIdFrom } from "./problem";
import { freshSession, SessionEnded, UpstreamUnavailable } from "./tokens";
import { callApi, clientContext, problemCode } from "./upstream";

// Reenvío de /bff/* a la API (ADR-004).

/**
 * Cabeceras de la respuesta de la API que pasan al navegador. Nunca Set-Cookie.
 * La CSP pasa porque el reporte HTML trae la suya (estilos por hash); si la API no
 * manda ninguna, se pone una que no permite nada.
 */
const RESPONSE_HEADERS = [
  "content-type",
  "retry-after",
  "content-disposition",
  "x-package-sha256",
  "content-security-policy",
];
export const API_FALLBACK_CSP = "default-src 'none'; frame-ancestors 'none'";

export const SESSION_STATE_HEADER = "X-Kotaro-Session";

export type SessionLookup = { sid?: string; session?: Session; hadCookie: boolean };

export async function lookupSession(req: Request, deps: BffDeps): Promise<SessionLookup> {
  const raw = readCookie(req.headers.get("cookie"), SESSION_COOKIE);
  const sid = verifySessionCookie(raw, deps.config.sessionSecret);
  const session = sid ? await deps.store.get(sid) : undefined;
  return { sid: session ? sid : undefined, session, hadCookie: raw !== undefined };
}

function isUser(v: unknown): v is SessionUser {
  if (typeof v !== "object" || v === null) return false;
  const u = v as Record<string, unknown>;
  return typeof u.id === "string" && typeof u.username === "string" && typeof u.role === "string";
}

function ended(requestId: string): Response {
  const res = problem("session_expired", requestId);
  res.headers.append("Set-Cookie", clearSessionCookieHeader());
  res.headers.set(SESSION_STATE_HEADER, "ended");
  return res;
}

async function forward(req: Request, deps: BffDeps): Promise<Response> {
  const url = new URL(req.url);
  const requestId = requestIdFrom(req.headers);
  if (!url.pathname.startsWith("/bff/")) return problem("not_found", requestId);

  const match = matchOperation(req.method, url.pathname.slice("/bff".length));
  if (!match || match.op.bffOnly) return problem("not_found", requestId);
  const { op } = match;

  const lookup = await lookupSession(req, deps);
  if (!csrfOk(req, deps.config.publicOrigin, lookup.session)) return problem("csrf_failed", requestId);
  if (op.auth && !lookup.session) {
    return lookup.hadCookie ? ended(requestId) : problem("unauthenticated", requestId);
  }

  // Cuerpo: solo los tipos que declara la operación, con su límite.
  let body: Uint8Array | undefined;
  let contentType: string | undefined;
  if (op.bodyTypes.length > 0) {
    contentType = mediaType(req.headers.get("content-type"));
    try {
      body = await readBody(req, op.bodyLimit);
    } catch (e) {
      if (e instanceof BodyTooLarge) return problem("payload_too_large", requestId);
      throw e;
    }
    if (body.byteLength > 0 && (!contentType || !op.bodyTypes.includes(contentType))) {
      return problem("unsupported_media_type", requestId, { accepted: op.bodyTypes });
    }
    // Sin cuerpo no se manda ni el cuerpo ni su tipo: si la operación lo exige, la
    // API responde con su propio error de validación.
    if (body.byteLength === 0) contentType = undefined;
  }

  const ctx = clientContext(req.headers, deps.config.trustProxy, requestId);
  const path = url.pathname.slice("/bff".length) + filterQuery(op, url.searchParams);
  const streaming = op.response === "sse" || op.response === "stream";

  const send = (accessToken?: string) =>
    callApi(deps, ctx, {
      method: op.method,
      path,
      accessToken,
      contentType,
      accept: req.headers.get("accept") ?? undefined,
      body,
      stream: op.response === "sse",
      signal: req.signal,
    });

  let upstream: Response;
  let session: Session | undefined;
  try {
    if (op.auth && lookup.sid) {
      session = await freshSession(deps, ctx, lookup.sid);
      upstream = await send(session.accessToken);
      // Un 401 con un token que creíamos vigente: un refresco y un reintento. La API
      // rechazó la autenticación antes de ejecutar nada, así que repetir es seguro.
      if (upstream.status === 401 && (await problemCode(upstream)) === "unauthenticated") {
        const rejected = session.accessToken;
        await upstream.body?.cancel();
        session = await freshSession(deps, ctx, lookup.sid, rejected);
        upstream = await send(session.accessToken);
        if (upstream.status === 401 && (await problemCode(upstream)) === "unauthenticated") {
          await deps.store.delete(lookup.sid);
          await upstream.body?.cancel();
          return ended(requestId);
        }
      }
    } else {
      upstream = await send();
    }
  } catch (e) {
    if (e instanceof SessionEnded) return ended(requestId);
    if (e instanceof UpstreamUnavailable) return problem("unavailable", requestId);
    if (req.signal.aborted) return new Response(null, { status: 499 });
    return problem("unavailable", requestId);
  }

  return relay(op, upstream, { deps, sid: lookup.sid, session, requestId, streaming });
}

async function relay(
  op: OperationSpec,
  upstream: Response,
  r: { deps: BffDeps; sid?: string; session?: Session; requestId: string; streaming: boolean },
): Promise<Response> {
  const headers = new Headers({ "Cache-Control": "no-store", "X-Request-ID": r.requestId });
  for (const h of RESPONSE_HEADERS) {
    const v = upstream.headers.get(h);
    if (v) headers.set(h, v);
  }
  if (!headers.has("content-security-policy")) headers.set("Content-Security-Policy", API_FALLBACK_CSP);
  const ok = upstream.status >= 200 && upstream.status < 300;

  if (ok && op.endsSession && r.sid) {
    // La API cortó todas las sesiones de la cuenta: esta también.
    await r.deps.store.delete(r.sid);
    headers.append("Set-Cookie", clearSessionCookieHeader());
    headers.set(SESSION_STATE_HEADER, "ended");
  }

  if (upstream.status === 204 || upstream.status === 304 || (op.response === "empty" && ok)) {
    await upstream.body?.cancel();
    return new Response(null, { status: upstream.status, headers });
  }

  if (ok && r.streaming) {
    if (op.response === "sse") headers.set("X-Accel-Buffering", "no");
    // Se releva sin leerlo ni guardarlo.
    return new Response(upstream.body, { status: upstream.status, headers });
  }

  // JSON (o un error): pequeño, se lee entero.
  const text = await upstream.text();
  if (ok && op.returnsUser && r.session) {
    try {
      const user: unknown = JSON.parse(text);
      if (isUser(user)) {
        r.session.user = user;
        await r.deps.store.set(r.session);
      }
    } catch {
      // se releva igual
    }
  }
  return new Response(text, { status: upstream.status, headers });
}

/** Reenvía y deja una línea de log por petición (fase 13). */
export async function handleBff(req: Request, deps: BffDeps): Promise<Response> {
  const started = performance.now();
  const res = await forward(req, deps);
  const url = new URL(req.url);
  const op = matchOperation(req.method, url.pathname.slice("/bff".length))?.op.id ?? "unknown";
  const requestId = res.headers.get("x-request-id") ?? requestIdFrom(req.headers);
  logRequest({
    request_id: requestId,
    op,
    method: req.method,
    status: res.status,
    duration_ms: Math.round(performance.now() - started),
    user: (await lookupSession(req, deps)).session?.user.id,
    ip: clientContext(req.headers, deps.config.trustProxy, requestId).clientIp,
    code: res.headers.get("x-kotaro-problem") ?? undefined,
  });
  return res;
}
