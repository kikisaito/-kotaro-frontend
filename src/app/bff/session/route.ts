import { defaultDeps } from "@/server/bff/deps";
import { getSession, login, logout } from "@/server/bff/session";

// GET: estado de la sesión y token CSRF · POST: entrar · DELETE: salir.
export const dynamic = "force-dynamic";

export function GET(req: Request) {
  return getSession(req, defaultDeps());
}

export function POST(req: Request) {
  return login(req, defaultDeps());
}

export function DELETE(req: Request) {
  return logout(req, defaultDeps());
}
