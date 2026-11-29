import Link from "@/components/ui/link";
import { redirect } from "next/navigation";
import { PublicShell } from "@/components/layout/public-shell";
import { currentSession } from "@/server/auth";
import { RegisterForm } from "./register-form";

export const metadata = { title: "Crear cuenta" };

export default async function Page() {
  if (await currentSession()) redirect("/proyectos");
  return (
    <PublicShell
      title="Crear cuenta"
      intro="Kotaro audita APIs que demuestres que son tuyas. Antes de tu primer proyecto aceptarás los términos de uso responsable."
    >
      <RegisterForm />
      <p className="text-ink-soft">
        ¿Ya tienes cuenta? <Link href="/entrar">Entra</Link>.
      </p>
    </PublicShell>
  );
}
