import "server-only";
import type { Session } from "../session/store";
import type { BffDeps } from "./deps";
import { logRequest } from "./log";
import { callApi, type ClientContext } from "./upstream";

// Refresco serializado (ADR-003): un refresh token de la API es de un solo uso y
// reusarlo revoca todas las sesiones de la cuenta. Por eso, por cada sesión del
// BFF, solo un refresco a la vez, y los que esperan reutilizan el par nuevo.

/** Margen: se refresca si al access token le queda menos que esto. */
export const REFRESH_MARGIN_MS = 60_000;

export class SessionEnded extends Error {
  constructor(readonly reason: "missing" | "refresh_rejected") {
    super(`sesión terminada: ${reason}`);
  }
}

export class UpstreamUnavailable extends Error {}

export type TokensOut = { access_token: string; refresh_token: string; expires_in: number };

export function isTokens(v: unknown): v is TokensOut {
  if (typeof v !== "object" || v === null) return false;
  const t = v as Record<string, unknown>;
  return (
    typeof t.access_token === "string" &&
    typeof t.refresh_token === "string" &&
    typeof t.expires_in === "number"
  );
}

/**
 * Devuelve la sesión con un access token vigente.
 *
 * `rejectedToken`: el access token que la API acaba de rechazar con 401. Si la
 * sesión ya tiene otro (otra petición refrescó mientras tanto), no se vuelve a
 * refrescar.
 */
export async function freshSession(
  deps: BffDeps,
  ctx: ClientContext,
  sid: string,
  rejectedToken?: string,
): Promise<Session> {
  const quick = await deps.store.get(sid);
  if (!quick) throw new SessionEnded("missing");
  if (!rejectedToken && quick.accessExpiresAt - deps.now() > REFRESH_MARGIN_MS) return quick;

  return deps.store.withLock(sid, async () => {
    const s = await deps.store.get(sid);
    if (!s) throw new SessionEnded("missing");
    if (
      rejectedToken ? s.accessToken !== rejectedToken : s.accessExpiresAt - deps.now() > REFRESH_MARGIN_MS
    ) {
      return s; // otro ya refrescó
    }

    let res: Response;
    try {
      res = await callApi(deps, ctx, {
        method: "POST",
        path: "/auth/refresh",
        contentType: "application/json",
        accept: "application/json",
        body: new TextEncoder().encode(JSON.stringify({ refresh_token: s.refreshToken })),
      });
    } catch {
      if (!rejectedToken && s.accessExpiresAt > deps.now()) return s; // aún sirve
      throw new UpstreamUnavailable();
    }
    // Un refresco rechazado es la señal de un reuso (robo de sesión): queda en el log.
    logRequest({
      request_id: ctx.requestId,
      op: "refreshTokens",
      method: "POST",
      status: res.status,
      duration_ms: 0,
      user: s.user.id,
      ip: ctx.clientIp,
      code: res.status === 200 ? undefined : "session_expired",
    });

    if (res.status === 200) {
      const body: unknown = await res.json().catch(() => null);
      if (!isTokens(body)) throw new UpstreamUnavailable();
      s.accessToken = body.access_token;
      s.refreshToken = body.refresh_token;
      s.accessExpiresAt = deps.now() + body.expires_in * 1000;
      await deps.store.set(s);
      return s;
    }
    if (res.status === 429 || res.status >= 500) {
      // La API está frenando o caída: el refresh token sigue sin usar.
      if (!rejectedToken && s.accessExpiresAt > deps.now()) return s;
      throw new UpstreamUnavailable();
    }
    // 401/4xx: refresh vencido, revocado o reusado (contención del robo de sesión).
    await deps.store.delete(sid);
    throw new SessionEnded("refresh_rejected");
  });
}
