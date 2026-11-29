"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "@/components/ui/link";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Endpoint } from "@/components/ui/code";
import { Select, TextField } from "@/components/ui/field";
import { Empty, ErrorState, Loading, Notice } from "@/components/ui/states";
import { Table, Td, THead, Th } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { POLICY_INFO, policyLabel } from "@/i18n/policies";
import { api } from "@/lib/api/client";
import { useOperations } from "@/lib/api/queries";
import { POLICIES, type Operation, type Policy } from "@/lib/api/types";
import { planConfirmSuggested } from "./bulk";
import { OperationEditor } from "./operation-editor";

type Filter = "pending" | "confirmed" | "all" | "retired";

function toggle(set: Set<string>, id: string, on: boolean) {
  if (on) set.add(id);
  else set.delete(id);
}

export function PolicyScreen({ id }: { id: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [filter, setFilter] = useState<Filter>("all");
  const [text, setText] = useState("");
  const [method, setMethod] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<Operation>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const [bulkPolicy, setBulkPolicy] = useState<Policy>("authenticated");
  const [bulkOwner, setBulkOwner] = useState("");
  const q = useOperations(id, filter === "retired");

  const rows = useMemo(() => {
    const all = q.data?.items ?? [];
    const t = text.trim().toLowerCase();
    return all.filter(
      (o) =>
        (filter === "retired" ? o.retired : !o.retired) &&
        (filter !== "pending" || !o.confirmed) &&
        (filter !== "confirmed" || o.confirmed) &&
        (!method || o.method === method) &&
        (!t || o.path.toLowerCase().includes(t) || (o.operation_id ?? "").toLowerCase().includes(t)),
    );
  }, [q.data, filter, text, method]);

  const refresh = () => qc.invalidateQueries({ queryKey: ["project", id] });

  async function bulk(groups: { policy: Policy; ids: string[]; owner?: string }[]) {
    setBusy(true);
    setError(undefined);
    let updated = 0;
    try {
      for (const g of groups) {
        const { data } = await api.PATCH("/projects/{project_id}/operations", {
          params: { path: { project_id: id } },
          body: { operation_ids: g.ids, policy: g.policy, owner_field: g.owner || null },
        });
        updated += data?.updated ?? 0;
      }
      setSelected(new Set());
      toast({ title: `${updated} operaciones actualizadas`, tone: "ok" });
    } catch (e) {
      setError(e);
    } finally {
      await refresh();
      setBusy(false);
    }
  }

  const chosen = (q.data?.items ?? []).filter((o) => selected.has(o.id));
  const plan = planConfirmSuggested(chosen);
  const allShown = rows.length > 0 && rows.every((o) => selected.has(o.id));
  const needsOwner = POLICY_INFO[bulkPolicy].owner;

  return (
    <main id="contenido" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold">Política</h1>
        <p className="text-ink-soft max-w-prose">
          Quién debería poder llamar a cada operación. Kotaro solo prueba las operaciones con la política
          confirmada, y la usa para saber qué es una falla.
        </p>
      </div>
      <Notice title="La seguridad que declara el contrato puede estar mal">
        La política sugerida sale del contrato y de la forma de la ruta. VAmPI, por ejemplo, declara mal la
        suya: revisa cada sugerencia antes de confirmarla.
      </Notice>

      {q.isPending ? (
        <Loading label="Cargando operaciones…" />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.summary.total === 0 && filter !== "retired" ? (
        <Empty
          title="Todavía no hay operaciones"
          action={
            <Link href={`/proyectos/${id}/contrato`} className={buttonClass("primary")}>
              Importar el contrato
            </Link>
          }
        >
          Las operaciones salen del contrato OpenAPI.
        </Empty>
      ) : (
        <>
          <p className="text-lg">
            <strong className="tabular-nums">{q.data.summary.confirmed}</strong> de{" "}
            <strong className="tabular-nums">{q.data.summary.total}</strong> operaciones confirmadas
          </p>

          <div className="flex flex-wrap items-end gap-4">
            <Select label="Mostrar" value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>
              <option value="all">Todas las activas</option>
              <option value="pending">Sin confirmar</option>
              <option value="confirmed">Confirmadas</option>
              <option value="retired">Retiradas</option>
            </Select>
            <Select label="Método" value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="">Todos</option>
              {["GET", "POST", "PUT", "PATCH", "DELETE"].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </Select>
            <TextField
              label="Buscar"
              placeholder="ruta u operationId"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>

          {selected.size > 0 ? (
            <section
              aria-label="Acciones en bloque"
              className="border-stamp bg-stamp-wash flex flex-col gap-3 rounded-[var(--radius-panel)] border p-4"
            >
              <p className="font-semibold">{selected.size} seleccionadas</p>
              <div className="flex flex-wrap items-end gap-3">
                <Button
                  variant="primary"
                  busy={busy}
                  disabled={plan.groups.length === 0}
                  onClick={() => bulk(plan.groups)}
                >
                  Confirmar la sugerida
                </Button>
                <span className="text-ink-soft">o</span>
                <Select
                  label="Plantilla"
                  value={bulkPolicy}
                  onChange={(e) => setBulkPolicy(e.target.value as Policy)}
                >
                  {POLICIES.map((p) => (
                    <option key={p} value={p}>
                      {POLICY_INFO[p].label}
                    </option>
                  ))}
                </Select>
                {needsOwner ? (
                  <TextField
                    label="Campo del dueño"
                    placeholder="owner, user_id…"
                    value={bulkOwner}
                    onChange={(e) => setBulkOwner(e.target.value)}
                  />
                ) : null}
                <Button
                  busy={busy}
                  disabled={needsOwner && !bulkOwner.trim()}
                  onClick={() => bulk([{ policy: bulkPolicy, ids: [...selected], owner: bulkOwner.trim() }])}
                >
                  Aplicar a las seleccionadas
                </Button>
                <Button variant="ghost" onClick={() => setSelected(new Set())}>
                  Quitar la selección
                </Button>
              </div>
              {plan.needOwner.length > 0 ? (
                <p className="text-sm">
                  {plan.needOwner.length} sugieren una política de propiedad y necesitan el campo del dueño:
                  confírmalas una a una o aplica la plantilla con su campo.
                </p>
              ) : null}
              {plan.noSuggestion.length > 0 ? (
                <p className="text-sm">{plan.noSuggestion.length} no tienen sugerencia.</p>
              ) : null}
            </section>
          ) : null}
          {error ? <ErrorState error={error} compact /> : null}

          {rows.length === 0 ? (
            <p className="text-ink-soft">Ninguna operación con esos filtros.</p>
          ) : (
            <Table caption="Operaciones del contrato">
              <THead>
                <tr>
                  <Th className="w-10">
                    <input
                      type="checkbox"
                      aria-label="Seleccionar todas las que se muestran"
                      className="accent-stamp size-4"
                      checked={allShown}
                      onChange={(e) =>
                        setSelected((s) => {
                          const n = new Set(s);
                          for (const o of rows) toggle(n, o.id, e.target.checked);
                          return n;
                        })
                      }
                    />
                  </Th>
                  <Th>Operación</Th>
                  <Th>Seguridad declarada</Th>
                  <Th>Sugerida</Th>
                  <Th>Confirmada</Th>
                  <Th>
                    <span className="sr-only">Acciones</span>
                  </Th>
                </tr>
              </THead>
              <tbody>
                {rows.map((o) => (
                  <tr key={o.id}>
                    <Td>
                      <input
                        type="checkbox"
                        aria-label={`Seleccionar ${o.method} ${o.path}`}
                        className="accent-stamp size-4"
                        checked={selected.has(o.id)}
                        onChange={(e) =>
                          setSelected((s) => {
                            const n = new Set(s);
                            toggle(n, o.id, e.target.checked);
                            return n;
                          })
                        }
                      />
                    </Td>
                    <Td>
                      <Endpoint method={o.method} path={o.path} />
                      {o.operation_id ? (
                        <div className="text-ink-soft font-mono text-xs">{o.operation_id}</div>
                      ) : null}
                    </Td>
                    <Td>{o.declares_security ? "Sí" : "No"}</Td>
                    <Td>{policyLabel(o.suggested_policy)}</Td>
                    <Td>
                      {o.confirmed ? (
                        <Badge tone="stamp">{policyLabel(o.policy)}</Badge>
                      ) : (
                        <Badge tone="neutral">Sin confirmar</Badge>
                      )}
                      {o.owner_field ? (
                        <div className="text-ink-soft mt-1 text-sm">
                          Dueño: <code className="font-mono">{o.owner_field}</code>
                        </div>
                      ) : null}
                    </Td>
                    <Td>
                      <Button
                        size="sm"
                        onClick={() => setEditing(o)}
                        aria-label={`Editar ${o.method} ${o.path}`}
                      >
                        Editar
                      </Button>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
          {q.data.summary.confirmed > 0 ? (
            <div>
              <Link href={`/proyectos/${id}/identidades`} className={buttonClass("primary")}>
                Siguiente: las identidades
              </Link>
            </div>
          ) : null}
        </>
      )}
      {editing ? (
        <OperationEditor
          projectId={id}
          op={editing}
          onClose={async (changed) => {
            setEditing(undefined);
            if (changed) {
              await refresh();
              toast({ title: "Política guardada", tone: "ok" });
            }
          }}
        />
      ) : null}
    </main>
  );
}
