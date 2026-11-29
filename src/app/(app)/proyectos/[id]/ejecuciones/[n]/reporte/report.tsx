"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { FindingStatusBadge, SeverityBadge, VerdictBadge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { ErrorState, Loading, Notice } from "@/components/ui/states";
import { moduleLabel } from "@/i18n/modules";
import { api, ApiError } from "@/lib/api/client";
import { keys } from "@/lib/api/queries";
import type { Report } from "@/lib/api/types";
import { download } from "@/lib/download";
import { formatDateTime, formatNumber } from "@/lib/format";
import { errorMessage } from "@/i18n/errors";

const SEVERITIES = ["critical", "high", "medium", "low", "info"] as const;

export function ReportScreen({ id, n }: { id: string; n: number }) {
  const q = useQuery({
    queryKey: keys.report(id, n),
    queryFn: async () =>
      (
        await api.GET("/projects/{project_id}/runs/{number}/report", {
          params: { path: { project_id: id, number: n }, query: { format: "json" } },
        })
      ).data as unknown as Report, // format=json: la operación admite tres formatos
    retry: false,
  });
  const [busy, setBusy] = useState(false);
  const [dlError, setDlError] = useState<unknown>();

  if (q.isPending) return <Loading label="Generando el reporte…" />;
  if (q.isError) {
    const notFinished = q.error instanceof ApiError && q.error.code === "run_not_finished";
    return (
      <main id="contenido" className="flex flex-col gap-4">
        <h1 className="text-3xl font-extrabold">Reporte de la ejecución #{n}</h1>
        {notFinished ? (
          <Notice>
            {errorMessage("run_not_finished")}{" "}
            <Link href={`/proyectos/${id}/ejecuciones/${n}`}>Seguirla en vivo</Link>
          </Notice>
        ) : (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        )}
      </main>
    );
  }
  const r = q.data;
  const s = r.summary;

  return (
    <main id="contenido" className="flex flex-col gap-8">
      <p>
        <Link href={`/proyectos/${id}/ejecuciones/${n}`}>← Ejecución #{n}</Link>
      </p>
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold">Reporte de la ejecución #{n}</h1>
        <p className="text-ink-soft">
          {r.project.name} · <span className="font-mono">{r.project.base_url}</span> · generado{" "}
          {formatDateTime(r.generated_at)}
        </p>
        <p className="text-sm">
          Módulos: {r.run.modules.map(moduleLabel).join(", ")} · {formatNumber(r.run.requests_sent)}{" "}
          peticiones
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {/* El HTML imprimible trae su propia CSP (sin scripts): se abre aparte, nunca dentro de la app. */}
        <a
          href={`/bff/projects/${id}/runs/${n}/report?format=html`}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass("primary")}
        >
          Versión imprimible
        </a>
        <Button
          busy={busy}
          onClick={async () => {
            setBusy(true);
            setDlError(undefined);
            try {
              await download(`/projects/${id}/runs/${n}/report?format=xlsx`, `reporte-${n}.xlsx`);
            } catch (e) {
              setDlError(e);
            } finally {
              setBusy(false);
            }
          }}
        >
          Descargar en Excel
        </Button>
        <Link href={`/proyectos/${id}/proteccion`} className={buttonClass()}>
          Paquete de protección
        </Link>
      </div>
      {dlError ? <ErrorState error={dlError} compact /> : null}

      <section aria-labelledby="resumen" className="grid gap-4 md:grid-cols-3">
        <h2 id="resumen" className="sr-only">
          Resumen
        </h2>
        <div className="border-line bg-surface rounded-[var(--radius-panel)] border p-5">
          <p className="text-ink-soft text-sm">Detectados</p>
          <p className="text-3xl font-extrabold tabular-nums">{s.detected}</p>
          <p className="text-sm">
            {s.new} nuevos · {s.resolved_in_this_run} resueltos en esta ejecución
          </p>
        </div>
        <div className="border-line bg-surface rounded-[var(--radius-panel)] border p-5">
          <p className="text-ink-soft text-sm">Cómo se corrigen</p>
          <p className="text-lg">
            <strong className="tabular-nums">{s.gateway_mitigable}</strong> los mitiga el paquete de
            protección
          </p>
          <p className="text-lg">
            <strong className="tabular-nums">{s.code_fixes}</strong> se corrigen en el código
          </p>
        </div>
        <div className="border-line bg-surface flex flex-col gap-2 rounded-[var(--radius-panel)] border p-5">
          <p className="text-ink-soft text-sm">Cobertura</p>
          {(["pass", "fail", "skipped", "error"] as const).map((v) => (
            <p key={v} className="flex items-center justify-between">
              <VerdictBadge value={v} /> <strong className="tabular-nums">{s.coverage[v]}</strong>
            </p>
          ))}
        </div>
      </section>

      <section aria-labelledby="por-severidad" className="flex flex-col gap-2">
        <h2 id="por-severidad" className="text-xl font-bold">
          Por severidad
        </h2>
        <p className="flex flex-wrap gap-4">
          {SEVERITIES.map((sev) => (
            <span key={sev} className="flex items-center gap-2">
              <SeverityBadge value={sev} /> <strong className="tabular-nums">{s.by_severity[sev]}</strong>
            </span>
          ))}
        </p>
      </section>

      <section aria-labelledby="detalle" className="flex flex-col gap-4">
        <h2 id="detalle" className="text-xl font-bold">
          Hallazgos
        </h2>
        {r.findings.length === 0 ? <p className="text-ink-soft">Ninguno en esta ejecución.</p> : null}
        <ol className="flex flex-col gap-4">
          {r.findings.map((f) => (
            <li
              key={f.id}
              className="border-line bg-surface flex flex-col gap-2 rounded-[var(--radius-panel)] border p-4"
            >
              <div className="flex flex-wrap items-center gap-2">
                <SeverityBadge value={f.severity} />
                <FindingStatusBadge value={f.status} />
                {f.new_in_this_run ? (
                  <span className="text-sm font-semibold">Nuevo en esta ejecución</span>
                ) : null}
              </div>
              <Link
                href={`/proyectos/${id}/hallazgos/${f.id}`}
                prefetch={false}
                className="font-semibold break-words"
              >
                {f.title}
              </Link>
              <p className="text-ink-soft text-sm">
                {f.owasp}
                {f.cwe ? ` · ${f.cwe}` : ""} · {f.identity}
                {f.operation ? ` · ${f.operation}` : ""}
              </p>
              <p className="max-w-prose whitespace-pre-line">{f.recommendation}</p>
              <p className="text-sm font-semibold">
                {f.gateway_mitigation ? "Lo mitiga el paquete de protección." : "Se corrige en el código."}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {r.resolved.length > 0 ? (
        <section aria-labelledby="resueltos" className="flex flex-col gap-2">
          <h2 id="resueltos" className="text-xl font-bold">
            Resueltos en esta ejecución
          </h2>
          <ul className="flex flex-col gap-1">
            {r.resolved.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center gap-2">
                <SeverityBadge value={x.severity} /> {x.title}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
