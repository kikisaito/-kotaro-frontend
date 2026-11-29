"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "@/components/ui/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Empty, ErrorState, Loading } from "@/components/ui/states";
import { Table, Td, THead, Th } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { errorMessage } from "@/i18n/errors";
import { api, ApiError } from "@/lib/api/client";
import { useIdentities, useResources } from "@/lib/api/queries";

const TYPE_RE = /^[a-z0-9_-]{1,60}$/;
const SOURCE: Record<string, string> = { manual: "A mano", discovered: "Descubierto", gateway: "Gateway" };

export function ResourcesScreen({ id, identityId }: { id: string; identityId: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const identities = useIdentities(id);
  const q = useResources(id, identityId);
  const identity = identities.data?.items.find((i) => i.id === identityId);
  const others = (identities.data?.items ?? []).filter((i) => !i.anonymous && i.id !== identityId);
  const [type, setType] = useState("");
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const [typeError, setTypeError] = useState<string>();

  const refresh = () => qc.invalidateQueries({ queryKey: ["project", id] });

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setTypeError(undefined);
    if (!TYPE_RE.test(type)) return setTypeError("Minúsculas, números, _ o - (por ejemplo book, user_id).");
    setBusy(true);
    setError(undefined);
    try {
      await api.POST("/projects/{project_id}/resources", {
        params: { path: { project_id: id } },
        body: { identity_id: identityId, resource_type: type, value: value.trim() },
      });
      setValue("");
      await refresh();
      toast({ title: "Recurso añadido", tone: "ok" });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main id="contenido" className="flex flex-col gap-6">
      <p>
        <Link href={`/proyectos/${id}/identidades`}>← Identidades</Link>
      </p>
      <h1 className="text-3xl font-extrabold">Recursos de {identity?.name ?? "la identidad"}</h1>
      <p className="text-ink-soft max-w-prose">
        Los objetos de tu API que son de esta identidad (por ejemplo, el título de un libro o el id de un
        pedido). Kotaro prueba si otra identidad puede leerlos.
      </p>
      <form method="post" onSubmit={add} className="flex flex-wrap items-end gap-3" noValidate>
        <TextField
          label="Tipo"
          placeholder="book"
          className="font-mono"
          value={type}
          onChange={(e) => setType(e.target.value)}
          error={typeError}
        />
        <TextField
          label="Valor"
          placeholder="bookTitle42"
          className="font-mono"
          maxLength={200}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <Button type="submit" variant="primary" busy={busy} disabled={!type || !value.trim()}>
          Añadir recurso
        </Button>
      </form>
      {error ? (
        <ErrorState error={error} compact>
          {error instanceof ApiError && error.code === "resource_taken" ? (
            <p>{errorMessage(error.code)}</p>
          ) : null}
        </ErrorState>
      ) : null}
      {q.isPending ? (
        <Loading rows={2} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.items.length === 0 ? (
        <Empty title="Sin recursos">Añádelos a mano o usa «Descubrir recursos» en las identidades.</Empty>
      ) : (
        <Table caption={`Recursos de ${identity?.name ?? "la identidad"}`}>
          <THead>
            <tr>
              <Th>Tipo</Th>
              <Th>Valor</Th>
              <Th>Origen</Th>
              <Th>
                <span className="sr-only">Acciones</span>
              </Th>
            </tr>
          </THead>
          <tbody>
            {q.data.items.map((r) => (
              <tr key={r.id}>
                <Td className="font-mono">{r.resource_type}</Td>
                <Td className="font-mono break-all">{r.value}</Td>
                <Td>{SOURCE[r.source] ?? r.source}</Td>
                <Td className="flex flex-wrap items-center gap-2">
                  {others.length > 0 ? (
                    <select
                      aria-label={`Pasar ${r.resource_type} ${r.value} a otra identidad`}
                      className="border-line-strong bg-surface h-8 rounded-[var(--radius-control)] border px-2 text-sm"
                      value=""
                      onChange={async (e) => {
                        const to = e.target.value;
                        if (!to) return;
                        try {
                          await api.PATCH("/projects/{project_id}/resources/{resource_id}", {
                            params: { path: { project_id: id, resource_id: r.id } },
                            body: { identity_id: to },
                          });
                          await refresh();
                          toast({ title: "Recurso movido", tone: "ok" });
                        } catch (err) {
                          setError(err);
                        }
                      }}
                    >
                      <option value="">Pasar a…</option>
                      {others.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name}
                        </option>
                      ))}
                    </select>
                  ) : null}
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Quitar ${r.resource_type} ${r.value}`}
                    onClick={async () => {
                      try {
                        await api.DELETE("/projects/{project_id}/resources/{resource_id}", {
                          params: { path: { project_id: id, resource_id: r.id } },
                        });
                        await refresh();
                      } catch (e) {
                        setError(e);
                      }
                    }}
                  >
                    Quitar
                  </Button>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </main>
  );
}
