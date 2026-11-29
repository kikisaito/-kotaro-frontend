"use client";

import Link from "next/link";
import { RunStatusBadge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Empty, ErrorState, Loading, Notice } from "@/components/ui/states";
import { Table, Td, THead, Th } from "@/components/ui/table";
import { moduleLabel } from "@/i18n/modules";
import { useOperations, useProject, useRuns } from "@/lib/api/queries";
import { formatDateTime, formatDuration, formatNumber } from "@/lib/format";

export type RunConfig = {
  modules?: string[];
  limits?: { rps?: number; max_requests?: number; max_minutes?: number };
  confirmed_risk?: boolean;
};

function duration(start: string | null, end: string | null): string {
  if (!start || !end) return "—";
  return formatDuration((new Date(end).getTime() - new Date(start).getTime()) / 1000);
}

export function RunsScreen({ id }: { id: string }) {
  const project = useProject(id);
  const ops = useOperations(id);
  const runs = useRuns(id);
  const verified = project.data?.verification.status === "verified";
  const confirmed = ops.data?.summary.confirmed ?? 0;
  const active = runs.data?.items.find((r) => r.status === "queued" || r.status === "running");
  const blocked = !verified
    ? "Verifica el proyecto antes de ejecutar."
    : confirmed === 0
      ? "Confirma la política de al menos una operación."
      : active
        ? `Ya hay una ejecución activa (#${active.number}).`
        : undefined;

  return (
    <main id="contenido" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-extrabold">Ejecuciones</h1>
          <p className="text-ink-soft max-w-prose">
            Cada ejecución audita tu API con los módulos y límites que elijas.
          </p>
        </div>
        {blocked ? (
          <span className="text-ink-soft max-w-xs text-sm">{blocked}</span>
        ) : (
          <Link href={`/proyectos/${id}/ejecuciones/nueva`} className={buttonClass("primary")}>
            Nueva ejecución
          </Link>
        )}
      </div>
      {active ? (
        <Notice title={`Ejecución #${active.number} en marcha`}>
          <Link href={`/proyectos/${id}/ejecuciones/${active.number}`}>Seguirla en vivo</Link>
        </Notice>
      ) : null}
      {runs.isPending ? (
        <Loading />
      ) : runs.isError ? (
        <ErrorState error={runs.error} onRetry={() => runs.refetch()} />
      ) : runs.data.items.length === 0 ? (
        <Empty title="Todavía no hay ejecuciones">
          {blocked ?? "Lanza la primera con los módulos que quieras probar."}
        </Empty>
      ) : (
        <Table caption="Ejecuciones del proyecto">
          <THead>
            <tr>
              <Th>Ejecución</Th>
              <Th>Estado</Th>
              <Th>Módulos</Th>
              <Th>Peticiones</Th>
              <Th>Duración</Th>
              <Th>Creada</Th>
            </tr>
          </THead>
          <tbody>
            {runs.data.items.map((r) => {
              const cfg = r.config as RunConfig;
              return (
                <tr key={r.number}>
                  <Td>
                    <Link
                      href={`/proyectos/${id}/ejecuciones/${r.number}`}
                      prefetch={false}
                      className="font-semibold"
                    >
                      #{r.number}
                    </Link>
                    {r.repeat_of ? (
                      <div className="text-ink-soft text-sm">repite la #{r.repeat_of}</div>
                    ) : null}
                  </Td>
                  <Td>
                    <RunStatusBadge value={r.status} />
                  </Td>
                  <Td className="text-sm">{(cfg.modules ?? []).map(moduleLabel).join(", ") || "—"}</Td>
                  <Td className="tabular-nums">{formatNumber(r.progress.requests_sent)}</Td>
                  <Td>{duration(r.started_at, r.finished_at)}</Td>
                  <Td>{formatDateTime(r.created_at)}</Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </main>
  );
}
