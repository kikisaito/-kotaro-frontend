import "server-only";
import type { BffDeps } from "./deps";

// Llamadas a la API por la red interna.

export const UPSTREAM_TIMEOUT_MS = 30_000;

export type ClientContext = {
  /** La IP real que puso el gateway (ADR-002), o undefined si no se confía en él. */
  clientIp: string | undefined;
  userAgent: string | undefined;
  requestId: string;
};

const IP_RE = /^[0-9A-Fa-f:.]{2,45}$/;

/**
 * El gateway SOBRESCRIBE X-Forwarded-For con la IP real, así que llega un solo
 * valor. Si llegaran varios, solo el último lo puso el gateway. Sin TRUST_PROXY
 * no se usa: el navegador podría mandar cualquier cosa.
 */
export function clientContext(headers: Headers, trustProxy: boolean, requestId: string): ClientContext {
  let clientIp: string | undefined;
  if (trustProxy) {
    const last = headers.get("x-forwarded-for")?.split(",").pop()?.trim();
    if (last && IP_RE.test(last)) clientIp = last;
  }
  const ua = headers.get("user-agent");
  return { clientIp, userAgent: ua ? ua.slice(0, 256) : undefined, requestId };
}

export type UpstreamRequest = {
  method: string;
  path: string; // con su query ya filtrada
  accessToken?: string;
  contentType?: string;
  accept?: string;
  body?: Uint8Array;
  /** Sin tiempo máximo (SSE): solo se corta cuando se va el navegador. */
  stream?: boolean;
  signal?: AbortSignal;
};

export async function callApi(deps: BffDeps, ctx: ClientContext, req: UpstreamRequest): Promise<Response> {
  const url = new URL(req.path, deps.config.apiUrl);
  const headers = new Headers({ "X-Request-ID": ctx.requestId });
  if (req.accept) headers.set("Accept", req.accept);
  if (req.contentType) headers.set("Content-Type", req.contentType);
  if (req.accessToken) headers.set("Authorization", `Bearer ${req.accessToken}`);
  if (ctx.clientIp && deps.config.apiClientIpKey) {
    // La API está en otra red: la IP va firmada (la API ignora X-Forwarded-For de un cliente).
    headers.set("X-Kotaro-BFF-Key", deps.config.apiClientIpKey);
    headers.set("X-Kotaro-Client-IP", ctx.clientIp);
  } else if (ctx.clientIp) {
    headers.set("X-Forwarded-For", ctx.clientIp);
  }
  if (ctx.userAgent) headers.set("User-Agent", ctx.userAgent);

  const signals = [req.signal, req.stream ? undefined : AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)].filter(
    (s): s is AbortSignal => s !== undefined,
  );
  return deps.fetch(url, {
    method: req.method,
    headers,
    body: req.body && req.body.byteLength > 0 ? (req.body as BodyInit) : undefined,
    redirect: "manual",
    cache: "no-store",
    signal: signals.length ? AbortSignal.any(signals) : undefined,
  });
}

/** Lee el `code` de un problem+json sin consumir la respuesta original. */
export async function problemCode(res: Response): Promise<string | undefined> {
  try {
    const body: unknown = await res.clone().json();
    if (typeof body === "object" && body !== null && typeof (body as { code?: unknown }).code === "string") {
      return (body as { code: string }).code;
    }
  } catch {
    // no era JSON
  }
  return undefined;
}
