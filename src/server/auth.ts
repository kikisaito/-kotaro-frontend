import "server-only";
import { cookies } from "next/headers";
import { defaultDeps } from "./bff/deps";
import { SESSION_COOKIE, verifySessionCookie } from "./session/cookie";
import type { SessionUser } from "./session/store";

// La sesión vista desde un Server Component o un layout (guardas de ruta).
// Solo el usuario y si se entró con segundo factor: nunca los tokens.

export type ServerSession = { user: SessionUser; mfaSession: boolean };

export async function currentSession(): Promise<ServerSession | undefined> {
  const deps = defaultDeps();
  const raw = (await cookies()).get(SESSION_COOKIE)?.value;
  const sid = verifySessionCookie(raw, deps.config.sessionSecret);
  const s = sid ? await deps.store.get(sid) : undefined;
  return s ? { user: s.user, mfaSession: s.mfaSession } : undefined;
}

/** Ruta interna a la que volver tras entrar: solo rutas relativas propias (sin redirección abierta). */
export function safeReturnPath(raw: string | null | undefined): string | undefined {
  if (!raw || raw.length > 512) return undefined;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return undefined;
  if (/[\u0000-\u001f\\]/.test(raw)) return undefined;
  if (raw.startsWith("/bff/") || raw.startsWith("/_next/")) return undefined;
  return raw;
}
