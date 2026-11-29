import Link from "@/components/ui/link";
import { redirect } from "next/navigation";
import { PublicShell } from "@/components/layout/public-shell";
import { Notice } from "@/components/ui/states";
import { currentSession, safeReturnPath } from "@/server/auth";
import { LoginForm } from "./login-form";

export const metadata = { title: "Entrar" };

const REASONS: Record<string, string> = {
  sesion: "Tu sesión terminó. Vuelve a entrar para continuar.",
  seguridad: "Cerramos tus sesiones por seguridad. Entra de nuevo.",
  password: "Cambiaste tu contraseña: entra con la nueva.",
  mfa: "Activaste el segundo factor: entra con tu contraseña y el código de tu app.",
};

export default async function Page({ searchParams }: PageProps<"/entrar">) {
  const sp = await searchParams;
  const volver = safeReturnPath(typeof sp.volver === "string" ? sp.volver : undefined) ?? "/proyectos";
  if (await currentSession()) redirect(volver);
  const reason = typeof sp.motivo === "string" ? REASONS[sp.motivo] : undefined;
  return (
    <PublicShell title="Entrar" intro="Audita tus APIs y lleva el control de sus hallazgos.">
      {reason ? <Notice>{reason}</Notice> : null}
      <LoginForm returnTo={volver} />
      <p className="text-ink-soft">
        ¿No tienes cuenta? <Link href="/registro">Crea una</Link>.
      </p>
    </PublicShell>
  );
}
