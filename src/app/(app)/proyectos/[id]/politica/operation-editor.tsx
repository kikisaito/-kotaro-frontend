"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Endpoint } from "@/components/ui/code";
import { Dialog } from "@/components/ui/dialog";
import { RadioGroup, TextField } from "@/components/ui/field";
import { ErrorState, Notice } from "@/components/ui/states";
import { errorMessage } from "@/i18n/errors";
import { POLICY_INFO } from "@/i18n/policies";
import { api, ApiError } from "@/lib/api/client";
import { POLICIES, type Operation, type Policy } from "@/lib/api/types";

const FIELD_RE = /^[A-Za-z0-9_.[\]-]+$/;
const TYPE_RE = /^[a-z0-9_-]{1,60}$/;

export function OperationEditor({
  projectId,
  op,
  onClose,
}: {
  projectId: string;
  op: Operation;
  onClose: (changed: boolean) => void;
}) {
  const [policy, setPolicy] = useState<Policy>(
    ((op.policy ?? op.suggested_policy) as Policy) || "authenticated",
  );
  const [owner, setOwner] = useState(op.owner_field ?? "");
  const [params, setParams] = useState(op.resource_parameters.map((p) => ({ ...p })));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const [ownerError, setOwnerError] = useState<string>();
  const ownerNeeded = POLICY_INFO[policy].owner;
  const changesTemplate = op.policy && op.policy !== policy && op.owner_field;
  const pathParams = op.parameters
    .filter((p) => p.in === "path" || p.in === "query")
    .map((p) => p.name ?? "");

  async function save(body: { policy: Policy | null }) {
    setOwnerError(undefined);
    if (body.policy && POLICY_INFO[body.policy].owner && !FIELD_RE.test(owner.trim())) {
      setOwnerError("Escribe el campo que identifica al dueño (letras, números, _ . [ ] -).");
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await api.PATCH("/projects/{project_id}/operations/{operation_id}", {
        params: { path: { project_id: projectId, operation_id: op.id } },
        body: {
          policy: body.policy,
          owner_field: body.policy && POLICY_INFO[body.policy].owner ? owner.trim() : null,
          resource_parameters: params
            .filter((p) => p.name.trim())
            .map((p) => ({ name: p.name.trim(), type: p.type })),
        },
      });
      onClose(true);
    } catch (e) {
      if (e instanceof ApiError && e.code === "owner_field_required") setOwnerError(errorMessage(e.code));
      else setError(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose(false)}
      title="Política de la operación"
      description={<Endpoint method={op.method} path={op.path} />}
    >
      <div className="flex flex-col gap-5">
        <RadioGroup
          legend="Plantilla"
          name="policy"
          value={policy}
          onChange={(v) => setPolicy(v as Policy)}
          options={POLICIES.map((p) => ({
            value: p,
            label: `${POLICY_INFO[p].label}${op.suggested_policy === p ? " (sugerida)" : ""}`,
            hint: POLICY_INFO[p].help,
          }))}
        />
        {ownerNeeded ? (
          <TextField
            label="Campo del dueño"
            required
            placeholder="owner, user_id, data.owner…"
            hint="El campo de la respuesta que dice de quién es el recurso."
            className="font-mono"
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
            error={ownerError}
          />
        ) : null}
        {changesTemplate ? (
          <Notice tone="warn">Cambiar a otra plantilla borra el campo del dueño.</Notice>
        ) : null}

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-semibold">Parámetros que identifican un recurso</legend>
          <p className="text-ink-soft text-sm">
            Qué parámetro lleva el id de un recurso y de qué tipo, para que Kotaro pruebe con los recursos de
            cada identidad.
          </p>
          {params.map((p, i) => (
            <div key={i} className="flex flex-wrap items-end gap-2">
              <TextField
                label="Parámetro"
                list={`params-${op.id}`}
                value={p.name}
                onChange={(e) =>
                  setParams((all) => all.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))
                }
              />
              <TextField
                label="Tipo de recurso"
                value={p.type}
                error={p.type && !TYPE_RE.test(p.type) ? "Minúsculas, números, _ o -." : undefined}
                onChange={(e) =>
                  setParams((all) => all.map((x, j) => (j === i ? { ...x, type: e.target.value } : x)))
                }
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setParams((all) => all.filter((_, j) => j !== i))}
              >
                Quitar
              </Button>
            </div>
          ))}
          <datalist id={`params-${op.id}`}>
            {pathParams.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
          <div>
            <Button size="sm" onClick={() => setParams((all) => [...all, { name: "", type: "" }])}>
              Añadir parámetro
            </Button>
          </div>
        </fieldset>

        {error ? <ErrorState error={error} compact /> : null}
        <div className="flex flex-wrap justify-end gap-2">
          {op.confirmed ? (
            <Button variant="ghost" busy={busy} onClick={() => save({ policy: null })}>
              Quitar la confirmación
            </Button>
          ) : null}
          <Button
            variant="primary"
            busy={busy}
            disabled={params.some((p) => p.type && !TYPE_RE.test(p.type))}
            onClick={() => save({ policy })}
          >
            Confirmar la política
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
