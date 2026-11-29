"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "@/components/ui/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { RunStatusBadge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { ErrorState, Loading, Notice, Progress } from "@/components/ui/states";
import { Table, Td, THead, Th } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { END_REASONS, moduleLabel } from "@/i18n/modules";
import { api } from "@/lib/api/client";
import { useRun } from "@/lib/api/queries";
import { formatDateTime, formatNumber } from "@/lib/format";
import { isTerminal, useRunLive } from "@/lib/run-live";
import type { RunConfig } from "../runs";

const LIVE_TEXT = {
  connecting: "Conectando…",
  live: "En vivo",
  polling: "Actualizando cada pocos segundos",
  off: "",
};

export function RunScreen({ id, n }: { id: string; n: number }) {
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToast();
  const q = useRun(id, n);
  const active = q.data !== undefined && !isTerminal(q.data.status);
  const live = useRunLive(id, n, active);
  const [busy, setBusy] = useState<"cancel" | "repeat">();
  const [error, setError] = useState<unknown>();

  async function cancel() {
    setBusy("cancel");
    setError(undefined);
    try {
      const { data } = await api.POST("/projects/{project_id}/runs/{number}/cancel", {
        params: { path: { project_id: id, number: n } },
      });
      qc.setQueryData(["project", id, "runs", n], (old: object | undefined) => ({ ...(old ?? {}), ...data }));
    } catch (e) {
      setError(e);
    } finally {
      setBusy(undefined);
    }
  }

  async function repeat() {
    setBusy("repeat");
    setError(undefined);
    try {
      const { data } = await api.POST("/projects/{project_id}/runs/{number}/repeat", {
        params: { path: { project_id: id, number: n } },
      });
      await qc.invalidateQueries({ queryKey: ["project", id] });
      toast({ title: `Ejecución #${data!.number} lanzada`, tone: "ok" });
      router.push(`/proyectos/${id}/ejecuciones/${data!.number}`);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(undefined);
    }
  }

  if (q.isPending) return <Loading label="Cargando la ejecución…" />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const r = q.data;
  const cfg = r.config as RunConfig;
  const failed = r.created_resources.failed_items;

  return (
    <main id="contenido" className="flex flex-col gap-6">
      <p>
        <Link href={`/proyectos/${id}/ejecuciones`}>← Ejecuciones</Link>
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-extrabold">Ejecución #{r.number}</h1>
        <RunStatusBadge value={r.status} />
        {active && LIVE_TEXT[live] ? (
          <span className="text-ink-soft text-sm" role="status">
            {LIVE_TEXT[live]}
          </span>
        ) : null}
      </div>
      {r.repeat_of ? <p className="text-ink-soft">Repite la configuración de la #{r.repeat_of}.</p> : null}

      <section
        aria-label="Progreso"
        className="border-line bg-surface flex flex-col gap-4 rounded-[var(--radius-panel)] border p-5"
      >
        <Progress value={r.progress.percent} label="Celdas evaluadas" />
        <dl className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
          <div>
            <dt className="text-ink-soft text-sm">Módulo actual</dt>
            <dd className="font-semibold">
              {r.progress.current_module ? moduleLabel(r.progress.current_module) : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-ink-soft text-sm">Celdas</dt>
            <dd className="font-semibold tabular-nums">
              {formatNumber(r.progress.cells_evaluated)} / {formatNumber(r.progress.cells_planned)}
            </dd>
          </div>
          <div>
            <dt className="text-ink-soft text-sm">Peticiones</dt>
            <dd className="font-semibold tabular-nums">{formatNumber(r.progress.requests_sent)}</dd>
          </div>
          <div>
            <dt className="text-ink-soft text-sm">Empezó</dt>
            <dd className="font-semibold">{formatDateTime(r.started_at)}</dd>
          </div>
        </dl>
        <p className="text-sm">
          Módulos: {(cfg.modules ?? []).map(moduleLabel).join(", ")} · {cfg.limits?.rps ?? "—"} peticiones/s,
          hasta {cfg.limits?.max_requests ?? "—"} peticiones o {cfg.limits?.max_minutes ?? "—"} min
        </p>
      </section>

      {r.cancel_requested && active ? (
        <Notice>Cancelando: el motor se detiene en la siguiente petición.</Notice>
      ) : null}
      {isTerminal(r.status) && r.end_reason ? (
        <Notice tone={r.status === "completed" ? "ok" : r.status === "failed" ? "danger" : "warn"}>
          {END_REASONS[r.end_reason] ?? r.end_reason}
          {r.end_reason === "verification_invalid" ? (
            <>
              {" "}
              <Link href={`/proyectos/${id}/verificacion`}>Ir a la verificación</Link>
            </>
          ) : null}
        </Notice>
      ) : null}

      {error ? <ErrorState error={error} compact /> : null}
      <div className="flex flex-wrap gap-2">
        {active ? (
          <Button variant="danger" busy={busy === "cancel"} disabled={r.cancel_requested} onClick={cancel}>
            Cancelar la ejecución
          </Button>
        ) : (
          <>
            <Link href={`/proyectos/${id}/hallazgos`} className={buttonClass("primary")}>
              Ver los hallazgos
            </Link>
            <Link href={`/proyectos/${id}/ejecuciones/${n}/matriz`} className={buttonClass()}>
              Ver la matriz
            </Link>
            <Link href={`/proyectos/${id}/ejecuciones/${n}/reporte`} className={buttonClass()}>
              Reporte
            </Link>
            <Button busy={busy === "repeat"} onClick={repeat}>
              Repetir
            </Button>
          </>
        )}
      </div>

      {r.created_resources.pending + r.created_resources.deleted + r.created_resources.failed > 0 ? (
        <section aria-labelledby="creados" className="flex flex-col gap-3">
          <h2 id="creados" className="text-xl font-bold">
            Lo que la ejecución creó en tu API
          </h2>
          <p>
            {r.created_resources.deleted} borrados, {r.created_resources.pending} pendientes de borrar,{" "}
            {r.created_resources.failed} que no se pudieron borrar.
          </p>
          {failed.length > 0 ? (
            <Table caption="Recursos que hay que borrar a mano">
              <THead>
                <tr>
                  <Th>Dónde</Th>
                  <Th>Operación</Th>
                  <Th>Error</Th>
                </tr>
              </THead>
              <tbody>
                {failed.map((f, i) => (
                  <tr key={i}>
                    <Td className="font-mono text-sm break-all">{f.location}</Td>
                    <Td className="font-mono text-sm">{f.operation}</Td>
                    <Td className="text-sm">{f.last_error ?? "—"}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : null}
        </section>
      ) : null}
    </main>
  );
}
