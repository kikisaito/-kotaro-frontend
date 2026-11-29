"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "@/components/ui/link";
import { buttonClass } from "@/components/ui/button";
import { ErrorState, Loading } from "@/components/ui/states";
import { api } from "@/lib/api/client";
import { keys } from "@/lib/api/queries";
import { formatDateTime } from "@/lib/format";
import { DiffView, WarningsView } from "../contract-parts";

export function ContractVersionScreen({ id, n }: { id: string; n: number }) {
  const q = useQuery({
    queryKey: keys.contract(id, n),
    queryFn: async () =>
      (
        await api.GET("/projects/{project_id}/contracts/{number}", {
          params: { path: { project_id: id, number: n } },
        })
      ).data!,
  });
  return (
    <main id="contenido" className="flex flex-col gap-6">
      <p>
        <Link href={`/proyectos/${id}/contrato`}>← Contrato</Link>
      </p>
      <h1 className="text-3xl font-extrabold">Versión {n} del contrato</h1>
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
            <dt className="text-ink-soft">Origen</dt>
            <dd className="break-all">
              {q.data.source === "url" ? (q.data.source_url ?? "URL") : "Archivo o texto pegado"}
            </dd>
            <dt className="text-ink-soft">OpenAPI</dt>
            <dd>
              {q.data.openapi_version} ({q.data.format.toUpperCase()})
            </dd>
            <dt className="text-ink-soft">Operaciones</dt>
            <dd>{q.data.operations}</dd>
            <dt className="text-ink-soft">Importada</dt>
            <dd>{formatDateTime(q.data.created_at)}</dd>
            <dt className="text-ink-soft">sha256</dt>
            <dd className="font-mono text-sm break-all">{q.data.sha256}</dd>
          </dl>
          <div>
            {/* Descarga directa por el BFF (GET con la cookie de sesión; se releva sin leerse). */}
            <a
              href={`/bff/projects/${id}/contracts/${n}/document`}
              download
              className={buttonClass("secondary", "sm")}
            >
              Descargar el documento original
            </a>
          </div>
          <WarningsView warnings={q.data.warnings} />
          <section aria-labelledby="cambios" className="flex flex-col gap-3">
            <h2 id="cambios" className="text-xl font-bold">
              Cambios respecto a la versión anterior
            </h2>
            <DiffView diff={q.data.diff} />
          </section>
        </>
      )}
    </main>
  );
}
