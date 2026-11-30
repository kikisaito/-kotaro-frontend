import "server-only";
import { clearSessionCookieHeader, sessionCookieHeader, signSessionId } from "../session/cookie";
import { newCsrfToken, newSessionId, type Session, type SessionUser } from "../session/store";
import { BodyTooLarge, mediaType, readBody } from "./body";
import { csrfOk } from "./csrf";
import type { BffDeps } from "./deps";
import { lookupSession, SESSION_STATE_HEADER } from "./forward";
import { problem, requestIdFrom } from "./problem";
import { isTokens } from "./tokens";
import { callApi, clientContext } from "./upstream";

// /bff/session (ADR-003): el navegador entra y sale por aquí; los tokens se quedan
// en el servidor. Respuesta pública de la sesión: nunca un token.

export type SessionView =
  { authenticated: false } | { authenticated: true; user: SessionUser; csrf: string; mfa_session: boolean };

function view(s: Session): SessionView {
  return { authenticated: true, user: s.user, csrf: s.csrf, mfa_session: s.mfaSession };
}

function json(body: unknown, status: number, requestId: string, extra?: HeadersInit): Response {
  const headers = new Headers(extra);
  headers.set("Content-Type", "application/json");
  headers.set("Cache-Control", "no-store");
  headers.set("X-Request-ID", requestId);
  return new Response(JSON.stringify(body), { status, headers });
}

export async function getSession(req: Request, deps: BffDeps): Promise<Response> {
  const requestId = requestIdFrom(req.headers);
  const { session, hadCookie } = await lookupSession(req, deps);
  if (session) return json(view(session), 200, requestId);
  const extra = hadCookie ? { "Set-Cookie": clearSessionCookieHeader() } : undefined;
  return json({ authenticated: false } satisfies SessionView, 200, requestId, extra);
}

type LoginInput = { username: string; password: string; totp?: string | null };

function parseLogin(raw: unknown): LoginInput | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const o = raw as Record<string, unknown>;
  // Solo los campos de LoginIn: lo demás no se reenvía.
  if (typeof o.username !== "string" || typeof o.password !== "string") return undefined;
  if (o.totp !== undefined && o.totp !== null && typeof o.totp !== "string") return undefined;
  return { username: o.username, password: o.password, ...(o.totp ? { totp: o.totp } : {}) };
}

export async function login(req: Request, deps: BffDeps): Promise<Response> {
  const requestId = requestIdFrom(req.headers);
  const previous = await lookupSession(req, deps);
  if (!csrfOk(req, deps.config.publicOrigin, previous.session)) return problem("csrf_failed", requestId);
  if (mediaType(req.headers.get("content-type")) !== "application/json") {
    return problem("unsupported_media_type", requestId, { accepted: ["application/json"] });
  }

  let input: LoginInput | undefined;
  try {
    input = parseLogin(JSON.parse(new TextDecoder().decode(await readBody(req, 4096))));
  } catch (e) {
    if (e instanceof BodyTooLarge) return problem("payload_too_large", requestId);
  }
  if (!input) return problem("bad_request", requestId);

  const ctx = clientContext(req.headers, deps.config.trustProxy, requestId);
  let res: Response;
  try {
    res = await callApi(deps, ctx, {
      method: "POST",
      path: "/auth/login",
      contentType: "application/json",
      accept: "application/json",
      body: new TextEncoder().encode(JSON.stringify(input)),
    });
  } catch {
    return problem("unavailable", requestId);
  }

  if (res.status !== 200) {
    // Errores de la API tal cual (invalid_credentials, mfa_required, account_locked…).
    const headers = new Headers({ "Cache-Control": "no-store", "X-Request-ID": requestId });
    for (const h of ["content-type", "retry-after"]) {
      const v = res.headers.get(h);
      if (v) headers.set(h, v);
    }
    return new Response(await res.text(), { status: res.status, headers });
  }

  const tokens: unknown = await res.json().catch(() => null);
  if (!isTokens(tokens)) return problem("unavailable", requestId);

  let user: unknown;
  try {
    const me = await callApi(deps, ctx, {
      method: "GET",
      path: "/me",
      accept: "application/json",
      accessToken: tokens.access_token,
    });
    user = me.ok ? await me.json() : undefined;
  } catch {
    user = undefined;
  }
  if (typeof user !== "object" || user === null || typeof (user as SessionUser).id !== "string") {
    return problem("unavailable", requestId);
  }

  // Fijación de sesión: el id viejo deja de valer y se emite uno nuevo.
  if (previous.sid) await deps.store.delete(previous.sid);
  const now = deps.now();
  const u = user as SessionUser;
  const session: Session = {
    id: newSessionId(),
    createdAt: now,
    lastSeenAt: now,
    accessToken: tokens.access_token,
    accessExpiresAt: now + tokens.expires_in * 1000,
    refreshToken: tokens.refresh_token,
    user: u,
    // Con el MFA activo, la API solo deja entrar con el código: la sesión tiene el segundo factor.
    mfaSession: u.mfa_enabled === true,
    csrf: newCsrfToken(),
  };
  await deps.store.set(session);
  const cookie = sessionCookieHeader(
    signSessionId(session.id, deps.config.sessionSecret),
    Math.floor(deps.config.absoluteTtlMs / 1000),
  );
  return json(view(session), 200, requestId, { "Set-Cookie": cookie, [SESSION_STATE_HEADER]: "started" });
}

export async function logout(req: Request, deps: BffDeps): Promise<Response> {
  const requestId = requestIdFrom(req.headers);
  const { sid, session } = await lookupSession(req, deps);
  if (!csrfOk(req, deps.config.publicOrigin, session)) return problem("csrf_failed", requestId);
  if (sid && session) {
    await deps.store.delete(sid);
    const ctx = clientContext(req.headers, deps.config.trustProxy, requestId);
    // La sesión del BFF se borra pase lo que pase; cerrar la de la API es lo mejor posible.
    await callApi(deps, ctx, {
      method: "POST",
      path: "/auth/logout",
      contentType: "application/json",
      accessToken: session.accessToken,
      body: new TextEncoder().encode(JSON.stringify({ refresh_token: session.refreshToken })),
    })
      .then((r) => r.body?.cancel())
      .catch(() => undefined);
  }
  return new Response(null, {
    status: 204,
    headers: {
      "Set-Cookie": clearSessionCookieHeader(),
      "Cache-Control": "no-store",
      "X-Request-ID": requestId,
      [SESSION_STATE_HEADER]: "ended",
    },
  });
}
