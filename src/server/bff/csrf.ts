import "server-only";
import { timingSafeEqual } from "node:crypto";
import type { Session } from "../session/store";

// CSRF (fase 1): toda petición que cambia algo debe venir del propio origen y traer
// la cabecera X-Kotaro-CSRF. Un sitio ajeno no puede poner esa cabecera sin CORS
// (que no hay) y la cookie es SameSite=Strict; con sesión, además, el valor debe
// ser el token de esa sesión.

export const CSRF_HEADER = "x-kotaro-csrf";

const SAFE = new Set(["GET", "HEAD"]);

export function csrfOk(req: Request, publicOrigin: string, session: Session | undefined): boolean {
  if (SAFE.has(req.method.toUpperCase())) return true;

  const origin = req.headers.get("origin");
  if (origin !== null) {
    if (origin !== publicOrigin) return false;
  } else if (req.headers.get("sec-fetch-site") !== "same-origin") {
    return false;
  }

  const given = req.headers.get(CSRF_HEADER);
  if (!given) return false;
  if (!session) return true;
  const a = Buffer.from(given);
  const b = Buffer.from(session.csrf);
  return a.length === b.length && timingSafeEqual(a, b);
}
