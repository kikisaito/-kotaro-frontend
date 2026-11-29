"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "@/components/ui/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { RunStatusBadge, SeverityBadge, VerificationBadge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { ConfirmDanger } from "@/components/ui/dialog";
import { Notice } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { errorMessage } from "@/i18n/errors";
import { api, ApiError } from "@/lib/api/client";
import { keys, useIdentities, useOperations, useProject } from "@/lib/api/queries";
import { formatDateTime } from "@/lib/format";
import { ProjectForm } from "../project-form";
import { projectSteps } from "./steps";

const SEVERITIES = ["critical", "high", "medium", "low", "info"] as const;

export function ProjectSummary({ id }: { id: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToast();
  const project = useProject(id);
  const ops = useOperations(id);
  const identities = useIdentities(id);
  const [editing, setEditing] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string>();

  if (!project.data) return null; // el marco muestra la carga y el error
  const p = project.data;
  const next = projectSteps(p, ops.data, identities.data?.items).find((s) => s.state !== "done");

  return (
    <main id="contenido" className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-extrabold break-words">{p.name}</h1>
          <VerificationBadge value={p.verification.status} />
          {p.is_lab ? <span className="text-ink-soft">Laboratorio</span> : null}
        </div>
        <p className="font-mono break-all">{p.base_url}</p>
        {p.description ? (
          <p className="text-ink-soft max-w-prose whitespace-pre-line">{p.description}</p>
        ) : null}
      </div>

      {next ? (
        <Notice title={`Siguiente paso: ${next.label.toLowerCase()}`}>
          <p>{next.note ?? "Continúa con el recorrido del proyecto."}</p>
          <Link href={`/proyectos/${id}/${next.slug}`} className={`${buttonClass("primary", "sm")} mt-3`}>
            Ir a {next.label.toLowerCase()}
          </Link>
        </Notice>
      ) : (
        <Notice tone="ok" title="Proyecto concluido">
          Al menos una ejecución completada y ningún hallazgo abierto.
        </Notice>
      )}

      <section aria-labelledby="estado" className="grid gap-6 md:grid-cols-2">
        <h2 id="estado" className="sr-only">
          Estado
        </h2>
        <div className="border-line bg-surface rounded-[var(--radius-panel)] border p-5">
          <h3 className="mb-3 font-bold">Hallazgos abiertos</h3>
          {p.summary.open_findings.total === 0 ? (
            <p className="text-ink-soft">Ninguno.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {SEVERITIES.filter((s) => p.summary.open_findings[s] > 0).map((s) => (
                <li key={s} className="flex items-center justify-between gap-3">
                  <SeverityBadge value={s} />
                  <span className="font-bold tabular-nums">{p.summary.open_findings[s]}</span>
                </li>
              ))}
            </ul>
          )}
          <Link href={`/proyectos/${id}/hallazgos`} className="mt-3 inline-block">
            Ver los hallazgos
          </Link>
        </div>
        <div className="border-line bg-surface rounded-[var(--radius-panel)] border p-5">
          <h3 className="mb-3 font-bold">Última ejecución</h3>
          {p.summary.last_run ? (
            <div className="flex flex-col gap-2">
              <p className="flex items-center gap-2">
                #{p.summary.last_run.number} <RunStatusBadge value={p.summary.last_run.status} />
              </p>
              <p className="text-ink-soft text-sm">Creada {formatDateTime(p.summary.last_run.created_at)}</p>
              <Link href={`/proyectos/${id}/ejecuciones/${p.summary.last_run.number}`}>Ver la ejecución</Link>
            </div>
          ) : (
            <p className="text-ink-soft">Todavía no hay ejecuciones.</p>
          )}
        </div>
      </section>

      <section aria-labelledby="ajustes" className="flex flex-col gap-4">
        <h2 id="ajustes" className="text-xl font-bold">
          Datos del proyecto
        </h2>
        {editing ? (
          <ProjectForm
            initial={{ name: p.name, description: p.description ?? "", base_url: p.base_url }}
            submitLabel="Guardar cambios"
            extra={
              <Button variant="ghost" onClick={() => setEditing(false)}>
                Cancelar
              </Button>
            }
            onSubmit={async (v) => {
              await api.PATCH("/projects/{project_id}", {
                params: { path: { project_id: id } },
                body: { name: v.name, description: v.description || null, base_url: v.base_url },
              });
              await qc.invalidateQueries({ queryKey: keys.project(id) });
              await qc.invalidateQueries({ queryKey: keys.projects });
              setEditing(false);
              toast({ title: "Cambios guardados", tone: "ok" });
            }}
          />
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setEditing(true)}>Editar datos</Button>
            <ConfirmDanger
              title="Borrar el proyecto"
              description="Se borran sus contratos, identidades, ejecuciones, hallazgos y paquetes. No se puede deshacer."
              confirmText={p.name}
              actionLabel="Borrar proyecto"
              busy={deleteBusy}
              error={deleteError}
              trigger={<Button variant="danger">Borrar proyecto…</Button>}
              onConfirm={async (typed) => {
                setDeleteBusy(true);
                setDeleteError(undefined);
                try {
                  await api.DELETE("/projects/{project_id}", {
                    params: { path: { project_id: id } },
                    body: { confirm_name: typed },
                  });
                  qc.removeQueries({ queryKey: keys.project(id) });
                  await qc.invalidateQueries({ queryKey: keys.projects });
                  toast({ title: "Proyecto borrado", tone: "ok" });
                  router.replace("/proyectos");
                } catch (e) {
                  setDeleteError(
                    e instanceof ApiError ? errorMessage(e.code, e.status) : errorMessage("network_error"),
                  );
                } finally {
                  setDeleteBusy(false);
                }
              }}
            />
          </div>
        )}
        <p className="text-ink-soft text-sm">
          Creado {formatDateTime(p.created_at)} · actualizado {formatDateTime(p.updated_at)}
        </p>
      </section>
    </main>
  );
}
