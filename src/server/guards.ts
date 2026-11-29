import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { currentSession, safeReturnPath, type ServerSession } from "./auth";

// Guardas de ruta en el servidor (fase 3). La API sigue siendo la que decide; esto
// solo evita mostrar pantallas que no van a funcionar.

async function requestedPath(): Promise<string> {
  return safeReturnPath((await headers()).get("x-kotaro-path")) ?? "/proyectos";
}

/** Exige sesión; sin ella, al login con la ruta para volver. */
export async function requireSession(): Promise<ServerSession> {
  const s = await currentSession();
  if (!s) redirect(`/entrar?volver=${encodeURIComponent(await requestedPath())}`);
  return s;
}

/** Exige sesión y los términos vigentes aceptados (la API los exige para crear proyectos). */
export async function requireMember(): Promise<ServerSession> {
  const s = await requireSession();
  const terms = s.user.terms as { accepted?: boolean } | undefined;
  if (terms && terms.accepted === false) {
    redirect(`/terminos?volver=${encodeURIComponent(await requestedPath())}`);
  }
  return s;
}

/**
 * Administración: un analista que escribe /admin a mano recibe «No encontrado»
 * (no se revela que existe). Si es admin, la pantalla decide qué hacer con el MFA.
 */
export async function requireAdmin(): Promise<ServerSession> {
  const s = await requireMember();
  if (s.user.role !== "admin") notFound();
  return s;
}
