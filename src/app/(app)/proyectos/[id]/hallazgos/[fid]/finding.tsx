"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "@/components/ui/link";
import { useState } from "react";
import { FindingStatusBadge, SeverityBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CodeBlock, Endpoint } from "@/components/ui/code";
import { ConfirmDanger, Dialog } from "@/components/ui/dialog";
import { RadioGroup, TextArea } from "@/components/ui/field";
import { ErrorState, Loading, Notice } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { errorMessage } from "@/i18n/errors";
import { moduleLabel } from "@/i18n/modules";
import { api, ApiError } from "@/lib/api/client";
import { keys } from "@/lib/api/queries";
import type { FindingDetail } from "@/lib/api/types";
import { STATUS_HELP } from "@/lib/findings";
import { formatDateTime } from "@/lib/format";

const EVENT_REASON: Record<string, string> = {
  detected: "Detectado",
  not_detected: "Se volvió a probar y no apareció",
  accepted_risk: "Aceptado como riesgo",
  false_positive: "Marcado como falso positivo",
  reverted: "Aceptación revertida",
  identity_deleted: "Se borró la identidad",
  operation_retired: "La operación salió del contrato",
};

/** La evidencia viene de la API auditada: siempre texto (JSON formateado sin evaluarlo). */
function evidenceText(e: unknown): string {
  if (typeof e === "string") return e;
  try {
    return JSON.stringify(e, null, 2) ?? "";
  } catch {
    return String(e);
  }
}

function References({ refs }: { refs: unknown }) {
  const list = Array.isArray(refs) ? refs : [];
  const urls = list
    .map((r) => (typeof r === "string" ? r : typeof r?.url === "string" ? r.url : ""))
    .filter(Boolean);
  if (urls.length === 0) return null;
  return (
    <ul className="flex list-disc flex-col gap-1 pl-5">
      {urls.map((u) =>
        /^https:\/\//.test(u) ? (
          <li key={u}>
            <a href={u} target="_blank" rel="noopener noreferrer" className="break-all">
              {u}
            </a>
          </li>
        ) : (
          <li key={u} className="break-all">
            {u}
          </li>
        ),
      )}
    </ul>
  );
}

function AcceptDialog({
  projectId,
  finding,
  onDone,
}: {
  projectId: string;
  finding: FindingDetail;
  onDone: (f: FindingDetail) => void;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<"accepted_risk" | "false_positive">("accepted_risk");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const valid = text.trim().length >= 10 && text.trim().length <= 1000;
  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      title="Aceptar el hallazgo"
      description="Deja constancia de por qué. Se puede revertir."
      trigger={<Button>Aceptar…</Button>}
    >
      <form
        method="post"
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError(undefined);
          try {
            const { data } = await api.POST("/projects/{project_id}/findings/{finding_id}/accept", {
              params: { path: { project_id: projectId, finding_id: finding.id } },
              body: { reason, justification: text.trim() },
            });
            onDone(data as FindingDetail);
            setOpen(false);
          } catch (err) {
            setError(err);
          } finally {
            setBusy(false);
          }
        }}
      >
        <RadioGroup
          legend="Motivo"
          name="reason"
          value={reason}
          onChange={(v) => setReason(v as typeof reason)}
          options={[
            {
              value: "accepted_risk",
              label: "Riesgo aceptado",
              hint: "Es real, pero decides no corregirlo (por ahora).",
            },
            {
              value: "false_positive",
              label: "Falso positivo",
              hint: "No es una falla. No cuenta para el paquete de protección.",
            },
          ]}
        />
        <TextArea
          label="Justificación"
          required
          maxLength={1000}
          hint={`${text.trim().length} de 10–1000 caracteres.`}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {error ? (
          <ErrorState error={error} compact>
            {error instanceof ApiError && error.code === "invalid_transition" ? (
              <p>Ahora está en otro estado: recarga la página.</p>
            ) : null}
          </ErrorState>
        ) : null}
        <div className="flex justify-end">
          <Button type="submit" variant="primary" busy={busy} disabled={!valid}>
            Aceptar el hallazgo
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export function FindingScreen({ id, fid }: { id: string; fid: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({
    queryKey: keys.finding(id, fid),
    queryFn: async () =>
      (
        await api.GET("/projects/{project_id}/findings/{finding_id}", {
          params: { path: { project_id: id, finding_id: fid } },
        })
      ).data!,
  });
  const [revertError, setRevertError] = useState<string>();

  // La respuesta de aceptar o revertir es el detalle completo: se redibuja con ella.
  const apply = async (f: FindingDetail, title: string) => {
    qc.setQueryData(keys.finding(id, fid), f);
    await qc.invalidateQueries({ queryKey: ["project", id, "findings"] });
    await qc.invalidateQueries({ queryKey: keys.project(id) });
    toast({ title, tone: "ok" });
  };

  if (q.isPending) return <Loading label="Cargando el hallazgo…" />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const f = q.data;
  const open = ["new", "persistent", "regression"].includes(f.status);

  return (
    <main id="contenido" className="flex flex-col gap-6">
      <p>
        <Link href={`/proyectos/${id}/hallazgos`}>← Hallazgos</Link>
      </p>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <SeverityBadge value={f.severity} />
          <FindingStatusBadge value={f.status} />
          <span className="text-ink-soft">{moduleLabel(f.module)}</span>
        </div>
        <h1 className="text-2xl font-extrabold break-words">{f.title}</h1>
        <p className="text-ink-soft">{STATUS_HELP[f.status]}</p>
      </div>

      <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
        {f.operation ? (
          <>
            <dt className="text-ink-soft">Operación</dt>
            <dd>
              <Endpoint method={f.operation.method} path={f.operation.path} />
            </dd>
          </>
        ) : null}
        <dt className="text-ink-soft">Identidad</dt>
        <dd>{f.identity.name}</dd>
        <dt className="text-ink-soft">Clasificación</dt>
        <dd>
          {f.owasp}
          {f.cwe ? ` · ${f.cwe}` : ""} · <code className="font-mono text-sm">{f.finding_type}</code>
          {f.rule ? <code className="font-mono text-sm"> · {f.rule}</code> : null}
        </dd>
        <dt className="text-ink-soft">Visto</dt>
        <dd>
          {f.occurrences} {f.occurrences === 1 ? "vez" : "veces"}, de la ejecución #{f.first_run} a la #
          {f.last_run}
        </dd>
        <dt className="text-ink-soft">Detectado</dt>
        <dd>{formatDateTime(f.detected_at)}</dd>
      </dl>

      <section
        aria-labelledby="que-hacer"
        className="border-stamp bg-surface flex flex-col gap-3 rounded-[var(--radius-panel)] border-l-4 p-5"
      >
        <h2 id="que-hacer" className="text-xl font-bold">
          Qué hacer
        </h2>
        <p className="max-w-prose whitespace-pre-line">{f.catalog.recommendation}</p>
        {f.catalog.gateway_mitigation ? (
          <p className="text-ok font-semibold">
            El paquete de protección lo mitiga en el gateway ({f.catalog.gateway_mitigation}), mientras lo
            corriges en el código.
          </p>
        ) : (
          <p className="font-semibold">
            Se corrige en el código de la API: el paquete de protección no lo cubre.
          </p>
        )}
        <References refs={f.catalog.references} />
      </section>

      {f.dismissal ? (
        <Notice
          title={f.dismissal.reason === "false_positive" ? "Marcado como falso positivo" : "Riesgo aceptado"}
        >
          <p className="whitespace-pre-line">{f.dismissal.justification}</p>
        </Notice>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {open ? (
          <AcceptDialog projectId={id} finding={f} onDone={(d) => apply(d, "Hallazgo aceptado")} />
        ) : null}
        {f.status === "accepted" ? (
          <ConfirmDanger
            title="Revertir la aceptación"
            description="El hallazgo vuelve a estar abierto (persistente)."
            actionLabel="Revertir"
            error={revertError}
            trigger={<Button>Revertir la aceptación…</Button>}
            onConfirm={async () => {
              setRevertError(undefined);
              try {
                const { data } = await api.POST("/projects/{project_id}/findings/{finding_id}/revert", {
                  params: { path: { project_id: id, finding_id: fid } },
                });
                await apply(data as FindingDetail, "Aceptación revertida");
              } catch (e) {
                setRevertError(
                  e instanceof ApiError ? errorMessage(e.code, e.status) : "No se pudo revertir.",
                );
              }
            }}
          />
        ) : null}
      </div>

      <section aria-labelledby="evidencia" className="flex flex-col gap-3">
        <h2 id="evidencia" className="text-xl font-bold">
          Evidencia
        </h2>
        <p className="text-ink-soft text-sm">
          Las últimas ocurrencias, con las credenciales enmascaradas. Es lo que respondió tu API: se muestra
          como texto.
        </p>
        {f.occurrences_detail.length === 0 ? <p className="text-ink-soft">Sin evidencia guardada.</p> : null}
        {f.occurrences_detail.map((o, i) => (
          <div key={i} className="flex flex-col gap-2">
            <p className="text-sm font-semibold">
              Ejecución #{o.run} · {formatDateTime(o.detected_at)}
            </p>
            {o.explanation ? <p className="max-w-prose">{o.explanation}</p> : null}
            <CodeBlock
              label={`Evidencia de la ejecución #${o.run}`}
              value={evidenceText(o.evidence)}
              limit={3000}
            />
          </div>
        ))}
      </section>

      <section aria-labelledby="historia" className="flex flex-col gap-3">
        <h2 id="historia" className="text-xl font-bold">
          Historia
        </h2>
        <ol className="border-line flex flex-col gap-3 border-l-2 pl-4">
          {f.events.map((e, i) => (
            <li key={i}>
              <p className="font-semibold">
                {EVENT_REASON[e.reason] ?? e.reason}
                {e.run ? ` · ejecución #${e.run}` : ""}
                {e.by_user ? " · por ti" : ""}
              </p>
              <p className="text-ink-soft text-sm">
                {e.from ? `${e.from} → ` : ""}
                {e.to} · {formatDateTime(e.at)}
              </p>
              {e.justification ? <p className="text-sm whitespace-pre-line">{e.justification}</p> : null}
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
