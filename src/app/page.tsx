import { connection } from "next/server";
import { apiStatus } from "@/server/health";

// Página provisional de la fase 0: comprueba que el frontend llega a la API por
// la red interna. Se reemplaza en la fase 3 por el inicio de sesión.
export default async function Home() {
  await connection(); // render dinámico: la CSP con nonce lo exige
  const status = await apiStatus();

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-3xl font-semibold">Kotaro</h1>
      <p className="text-muted">Auditoría y hardening de APIs. El frontend está en construcción.</p>
      <section aria-labelledby="estado" className="border-line rounded-lg border p-4">
        <h2 id="estado" className="mb-2 font-medium">
          Estado de la plataforma
        </h2>
        {status.ok ? (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt>API</dt>
            <dd>En línea · versión {status.version}</dd>
            <dt>Base de datos</dt>
            <dd>{status.ready ? "Responde" : "No responde"}</dd>
            {status.labMode ? (
              <>
                <dt>Modo</dt>
                <dd>Laboratorio</dd>
              </>
            ) : null}
          </dl>
        ) : (
          <p role="alert" className="text-sm">
            {status.reason === "unreachable"
              ? "No se pudo contactar con la API."
              : "La API respondió algo inesperado."}
          </p>
        )}
      </section>
    </main>
  );
}
