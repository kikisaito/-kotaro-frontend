"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { FindingStatusBadge, SeverityBadge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { Endpoint } from "@/components/ui/code";
import { Select } from "@/components/ui/field";
import { Empty, ErrorState, Loading } from "@/components/ui/states";
import { FINDING_STATUS, SEVERITY } from "@/i18n/labels";
import { moduleLabel } from "@/i18n/modules";
import { api, bffFetch, ApiError } from "@/lib/api/client";
import { keys, useIdentities } from "@/lib/api/queries";
import type { Finding } from "@/lib/api/types";
import {
  groupFindings,
  readFilters,
  STATUS_HELP,
  toggleInList,
  writeFilters,
  type Filters,
} from "@/lib/findings";
import { formatNumber } from "@/lib/format";
import { errorMessage } from "@/i18n/errors";

const PAGE = 50;
const SEVERITIES = ["critical", "high", "medium", "low", "info"];
const STATUSES = ["new", "persistent", "regression", "resolved", "accepted"];

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "rounded-[var(--radius-control)] border px-2.5 py-1 text-sm font-semibold",
        on ? "border-stamp bg-stamp-wash text-ink" : "border-line-strong text-ink-soft hover:bg-surface-2",
      )}
    >
      {children}
    </button>
  );
}

// En las listas largas, sin precarga: Next precargaría un enlace por hallazgo visible
// (cientos de peticiones de golpe, y el gateway responde 429).
function Row({ projectId, f }: { projectId: string; f: Finding }) {
  return (
    <li className="grid gap-x-4 gap-y-1 py-3 sm:grid-cols-[auto_1fr_auto]">
      <SeverityBadge value={f.severity} />
      <div className="min-w-0">
        <Link
          href={`/proyectos/${projectId}/hallazgos/${f.id}`}
          prefetch={false}
          className="font-semibold break-words"
        >
          {f.title}
        </Link>
        <div className="text-ink-soft flex flex-wrap gap-x-3 text-sm">
          {f.operation ? <Endpoint method={f.operation.method} path={f.operation.path} /> : null}
          <span>{f.identity.name}</span>
          <span>{f.owasp}</span>
          <span>
            {f.occurrences} {f.occurrences === 1 ? "vez" : "veces"}
          </span>
        </div>
      </div>
      <FindingStatusBadge value={f.status} />
    </li>
  );
}

export function FindingsScreen({ id }: { id: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const filters = readFilters(sp);
  const offset = Math.max(0, Number(sp.get("offset")) || 0);
  const grouped = sp.get("ver") !== "lista";
  const identities = useIdentities(id);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<unknown>();

  const q = useQuery({
    queryKey: keys.findings(id, { ...filters, offset: String(offset) } as Record<string, string>),
    queryFn: async () =>
      (
        await api.GET("/projects/{project_id}/findings", {
          params: {
            path: { project_id: id },
            query: { ...filters, open: filters.open as "true" | undefined, limit: PAGE, offset },
          },
        })
      ).data!,
    placeholderData: keepPreviousData,
  });

  const go = (f: Filters, extra: Record<string, string> = {}) =>
    router.replace(`${pathname}${writeFilters(f, { ...(grouped ? {} : { ver: "lista" }), ...extra })}`, {
      scroll: false,
    });

  async function exportXlsx() {
    setExporting(true);
    setExportError(undefined);
    try {
      const res = await bffFetch(`/projects/${id}/findings/export${writeFilters(filters)}`);
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "hallazgos.xlsx";
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e) {
      setExportError(e);
    } finally {
      setExporting(false);
    }
  }

  return (
    <main id="contenido" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-extrabold">Hallazgos</h1>
        <Button busy={exporting} onClick={exportXlsx}>
          Exportar a Excel
        </Button>
      </div>
      {exportError ? (
        <ErrorState error={exportError} compact>
          {exportError instanceof ApiError && exportError.code === "export_too_large" ? (
            <p>{errorMessage(exportError.code)}</p>
          ) : null}
        </ErrorState>
      ) : null}

      <section aria-label="Filtros" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">Severidad</span>
          {SEVERITIES.map((s) => (
            <Chip
              key={s}
              on={(filters.severity ?? "").split(",").includes(s)}
              onClick={() => go({ ...filters, severity: toggleInList(filters.severity, s) })}
            >
              {SEVERITY[s]!.label}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">Estado</span>
          <Chip
            on={filters.open === "true"}
            onClick={() => go({ ...filters, open: filters.open ? undefined : "true" })}
          >
            Solo abiertos
          </Chip>
          {STATUSES.map((s) => (
            <Chip
              key={s}
              on={(filters.status ?? "").split(",").includes(s)}
              onClick={() => go({ ...filters, status: toggleInList(filters.status, s) })}
            >
              {FINDING_STATUS[s]!.label}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <Select
            label="Identidad"
            value={filters.identity_id ?? ""}
            onChange={(e) => go({ ...filters, identity_id: e.target.value || undefined })}
          >
            <option value="">Todas</option>
            {(identities.data?.items ?? []).map((i) => (
              <option key={i.id} value={i.id}>
                {i.anonymous ? "Anónima" : i.name}
              </option>
            ))}
          </Select>
          <Select
            label="Ver"
            value={grouped ? "grupos" : "lista"}
            onChange={(e) =>
              router.replace(
                `${pathname}${writeFilters(filters, e.target.value === "lista" ? { ver: "lista" } : {})}`,
                {
                  scroll: false,
                },
              )
            }
          >
            <option value="grupos">Agrupados por tipo</option>
            <option value="lista">Lista</option>
          </Select>
          {Object.keys(filters).length ? (
            <Button variant="ghost" onClick={() => go({})}>
              Quitar filtros
            </Button>
          ) : null}
        </div>
      </section>

      <details className="border-line rounded-[var(--radius-panel)] border p-4">
        <summary className="cursor-pointer font-semibold">Qué significa cada estado</summary>
        <dl className="mt-3 grid gap-x-4 gap-y-2 sm:grid-cols-[auto_1fr]">
          {STATUSES.map((s) => (
            <div key={s} className="contents">
              <dt>
                <FindingStatusBadge value={s} />
              </dt>
              <dd>{STATUS_HELP[s]}</dd>
            </div>
          ))}
        </dl>
      </details>

      {q.isPending ? (
        <Loading label="Cargando hallazgos…" />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.items.length === 0 ? (
        <Empty
          title={Object.keys(filters).length ? "Ningún hallazgo con esos filtros" : "Sin hallazgos"}
          action={
            Object.keys(filters).length ? undefined : (
              <Link href={`/proyectos/${id}/ejecuciones`} className={buttonClass("primary")}>
                Ir a las ejecuciones
              </Link>
            )
          }
        >
          {Object.keys(filters).length ? null : "Los hallazgos aparecen cuando termina una ejecución."}
        </Empty>
      ) : (
        <>
          <p className="text-ink-soft" aria-live="polite">
            {formatNumber(q.data.total)} hallazgos · mostrando {offset + 1}–{offset + q.data.items.length}
          </p>
          {grouped ? (
            <div className="flex flex-col gap-4">
              {groupFindings(q.data.items).map((g) => (
                <section
                  key={g.key}
                  aria-label={g.findingType}
                  className="border-line bg-surface rounded-[var(--radius-panel)] border px-4"
                >
                  <h2 className="border-line flex flex-wrap items-center gap-x-3 border-b py-3 font-bold">
                    <SeverityBadge value={g.items[0]!.severity} />
                    <span>{moduleLabel(g.items[0]!.module)}</span>
                    <code className="text-ink-soft font-mono text-sm font-normal">
                      {g.findingType}
                      {g.rule ? ` · ${g.rule}` : ""}
                    </code>
                    <span className="text-ink-soft text-sm font-normal">({g.items.length})</span>
                  </h2>
                  <ul className="divide-line divide-y">
                    {g.items.map((f) => (
                      <Row key={f.id} projectId={id} f={f} />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          ) : (
            <ul className="border-line bg-surface divide-line divide-y rounded-[var(--radius-panel)] border px-4">
              {q.data.items.map((f) => (
                <Row key={f.id} projectId={id} f={f} />
              ))}
            </ul>
          )}
          {q.data.total > PAGE ? (
            <nav aria-label="Páginas" className="flex gap-2">
              <Button
                disabled={offset === 0}
                onClick={() => go(filters, { offset: String(Math.max(0, offset - PAGE)) })}
              >
                Anteriores
              </Button>
              <Button
                disabled={offset + PAGE >= q.data.total}
                onClick={() => go(filters, { offset: String(offset + PAGE) })}
              >
                Siguientes
              </Button>
            </nav>
          ) : null}
        </>
      )}
    </main>
  );
}
