"use client";

import Link from "next/link";
import { RunStatusBadge, VerificationBadge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { Stamp } from "@/components/ui/stamp";
import { Empty, ErrorState, Loading } from "@/components/ui/states";
import { SEVERITY } from "@/i18n/labels";
import { useProjects } from "@/lib/api/queries";
import { formatRelative } from "@/lib/format";
import type { Project } from "@/lib/api/types";

const SEV_ORDER = ["critical", "high", "medium", "low", "info"] as const;
const SEV_TEXT: Record<string, string> = {
  critical: "text-sev-critical",
  high: "text-sev-high",
  medium: "text-sev-medium",
  low: "text-sev-low",
  info: "text-sev-info",
};

function OpenFindings({ counts }: { counts: Project["summary"]["open_findings"] }) {
  if (counts.total === 0) return <span className="text-ink-soft">Sin hallazgos abiertos</span>;
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1">
      {SEV_ORDER.filter((s) => counts[s] > 0).map((s) => (
        <span key={s} className={cn("font-semibold tabular-nums", SEV_TEXT[s])}>
          {counts[s]} {SEVERITY[s]!.label.toLowerCase()}
          {counts[s] === 1 ? "" : "s"}
        </span>
      ))}
    </span>
  );
}

export function ProjectList() {
  const q = useProjects();
  return (
    <main id="contenido" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-extrabold">Proyectos</h1>
        <Link href="/proyectos/nuevo" className={buttonClass("primary")}>
          Nuevo proyecto
        </Link>
      </div>
      {q.isPending ? (
        <Loading label="Cargando proyectos…" />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.items.length === 0 ? (
        <Empty
          title="Todavía no tienes proyectos"
          action={
            <Link href="/proyectos/nuevo" className={buttonClass("primary")}>
              Nuevo proyecto
            </Link>
          }
        >
          Un proyecto es una API tuya: registras su URL, demuestras que es tuya, subes su contrato OpenAPI y
          Kotaro la audita.
        </Empty>
      ) : (
        <ul className="border-line bg-surface divide-line divide-y rounded-[var(--radius-panel)] border">
          {q.data.items.map((p) => (
            <li key={p.id} className="grid gap-x-6 gap-y-2 p-4 md:grid-cols-[1fr_auto]">
              <div className="flex min-w-0 flex-col gap-1">
                <Link href={`/proyectos/${p.id}`} prefetch={false} className="truncate text-lg font-bold">
                  {p.name}
                </Link>
                <span className="text-ink-soft truncate font-mono text-sm">{p.base_url}</span>
                <OpenFindings counts={p.summary.open_findings} />
              </div>
              <div className="flex flex-wrap items-center gap-2 md:justify-end">
                {p.is_lab ? <span className="text-ink-soft text-sm">Laboratorio</span> : null}
                <VerificationBadge value={p.verification.status} />
                {p.summary.last_run ? (
                  <span className="flex items-center gap-2 text-sm">
                    Ejecución #{p.summary.last_run.number}{" "}
                    <RunStatusBadge value={p.summary.last_run.status} />
                    <span className="text-ink-soft">{formatRelative(p.summary.last_run.created_at)}</span>
                  </span>
                ) : (
                  <span className="text-ink-soft text-sm">Sin ejecuciones</span>
                )}
                {p.summary.concluded ? <Stamp state="done" className="ml-1" /> : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
