import Link from "@/components/ui/link";
import { PublicShell } from "@/components/layout/public-shell";
import { ErrorState } from "@/components/ui/states";
import { currentSession, safeReturnPath } from "@/server/auth";
import { serverApi } from "@/server/api";
import { AcceptTerms } from "./accept-terms";

export const metadata = { title: "Términos de uso responsable" };

// El texto es de la interfaz; la versión vigente la publica la API (getTerms) y
// aceptarla es lo que exige la base de datos para crear proyectos.
export default async function Page({ searchParams }: PageProps<"/terminos">) {
  const sp = await searchParams;
  const volver = safeReturnPath(typeof sp.volver === "string" ? sp.volver : undefined) ?? "/proyectos";
  const session = await currentSession();
  let version: string | undefined;
  let loadError: unknown;
  try {
    version = (await serverApi.GET("/terms")).data?.current_version;
  } catch (e) {
    loadError = e;
  }
  const terms = session?.user.terms as { accepted?: boolean; accepted_version?: string | null } | undefined;

  return (
    <PublicShell title="Términos de uso responsable" intro={version ? `Versión ${version}` : undefined}>
      {loadError ? <ErrorState error={loadError} /> : null}
      <article className="flex max-w-prose flex-col gap-4">
        <p>
          Kotaro envía peticiones de prueba a APIs para encontrar fallas de seguridad. Usado sobre una API
          ajena, eso es un ataque. Por eso:
        </p>
        <ol className="flex list-decimal flex-col gap-3 pl-6">
          <li>
            <strong>Solo auditas APIs tuyas o que tienes permiso escrito para probar.</strong> Antes de enviar
            una sola petición, Kotaro te pide demostrar que controlas el dominio (un archivo o un registro
            DNS) y lo vuelve a comprobar antes de cada ejecución.
          </li>
          <li>
            <strong>Las pruebas pueden cargar o escribir en tu API.</strong> Por defecto solo se lee. Los
            módulos que escriben o envían ráfagas están marcados y piden tu confirmación en cada ejecución.
            Úsalos en un entorno de pruebas, no en producción, salvo que sepas lo que hacen.
          </li>
          <li>
            <strong>Las credenciales que des para las pruebas se guardan cifradas</strong> y no vuelven a
            mostrarse. Usa cuentas de prueba, nunca las de personas reales.
          </li>
          <li>
            <strong>Todo queda registrado.</strong> Cada verificación, ejecución y bloqueo se guarda en una
            bitácora inmutable. Un intento de usar Kotaro contra terceros se bloquea y se revisa.
          </li>
          <li>
            <strong>Los hallazgos son orientativos.</strong> Kotaro reduce los falsos positivos, pero no
            sustituye una revisión humana ni garantiza que una API sin hallazgos sea segura.
          </li>
        </ol>
      </article>
      {session && version ? (
        terms?.accepted && terms.accepted_version === version ? (
          <p className="text-ok font-semibold">
            Ya aceptaste esta versión. <Link href={volver}>Continuar</Link>
          </p>
        ) : (
          <AcceptTerms version={version} returnTo={volver} />
        )
      ) : !session ? (
        <p className="text-ink-soft">
          <Link href="/registro">Crea una cuenta</Link> o <Link href="/entrar">entra</Link> para aceptarlos.
        </p>
      ) : null}
    </PublicShell>
  );
}
