"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ErrorState, Notice } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api/client";
import type { Discovery as DiscoveryResult, Identity } from "@/lib/api/types";

// Descubrimiento de recursos: GET de listado como cada identidad. Lo que ven varias
// identidades no se asigna solo (puede ser justamente un BOLA en el listado): el
// usuario decide de quién es, o lo descarta.

type Ambiguous = { resource_type: string; value: string };
type Err = { identity?: string; operation?: string; reason?: string };

function asAmbiguous(v: unknown): Ambiguous | undefined {
  if (typeof v !== "object" || v === null) return undefined;
  const o = v as Record<string, unknown>;
  return typeof o.resource_type === "string" && typeof o.value === "string"
    ? { resource_type: o.resource_type, value: o.value }
    : undefined;
}

export function Discovery({ projectId, identities }: { projectId: string; identities: Identity[] }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const [result, setResult] = useState<DiscoveryResult>();
  const [pending, setPending] = useState<Ambiguous[]>([]);
  const [owner, setOwner] = useState<Record<string, string>>({});
  const [assignError, setAssignError] = useState<unknown>();

  async function discover() {
    setBusy(true);
    setError(undefined);
    try {
      const { data } = await api.POST("/projects/{project_id}/resources/discover", {
        params: { path: { project_id: projectId } },
        body: {},
      });
      setResult(data!);
      setPending((data!.ambiguous as unknown[]).map(asAmbiguous).filter((a): a is Ambiguous => !!a));
      await qc.invalidateQueries({ queryKey: ["project", projectId] });
      toast({ title: `${data!.created} recursos descubiertos`, tone: "ok" });
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  async function assign(a: Ambiguous) {
    const key = `${a.resource_type}:${a.value}`;
    const identity = owner[key];
    if (!identity) return;
    setAssignError(undefined);
    try {
      await api.POST("/projects/{project_id}/resources", {
        params: { path: { project_id: projectId } },
        body: { identity_id: identity, resource_type: a.resource_type, value: a.value },
      });
      setPending((p) => p.filter((x) => x !== a));
      await qc.invalidateQueries({ queryKey: ["project", projectId] });
    } catch (e) {
      setAssignError(e);
    }
  }

  return (
    <section
      aria-labelledby="descubrir"
      className="border-line bg-surface flex flex-col gap-4 rounded-[var(--radius-panel)] border p-5"
    >
      <h2 id="descubrir" className="text-xl font-bold">
        Descubrir recursos
      </h2>
      <p className="text-ink-soft max-w-prose">
        Kotaro llama a los listados del contrato (GET sin parámetros que tienen un detalle) como cada
        identidad y le asigna lo que solo ve ella. Como mucho 100 peticiones.
      </p>
      <div>
        <Button variant="primary" busy={busy} disabled={identities.length === 0} onClick={discover}>
          Descubrir recursos
        </Button>
      </div>
      {error ? <ErrorState error={error} compact /> : null}
      {result ? (
        <div className="flex flex-col gap-3">
          <p>
            <strong>{result.created}</strong> recursos asignados con <strong>{result.requests}</strong>{" "}
            peticiones.
          </p>
          {(result.errors as Err[]).length > 0 ? (
            <Notice tone="warn" title="Algunos listados fallaron">
              <ul className="list-disc pl-5">
                {(result.errors as Err[]).slice(0, 10).map((e, i) => (
                  <li key={i}>
                    {String(e.identity ?? "")} ·{" "}
                    <span className="font-mono">{String(e.operation ?? "")}</span>
                    {e.reason ? ` (${String(e.reason)})` : ""}
                  </li>
                ))}
              </ul>
            </Notice>
          ) : null}
          {pending.length > 0 ? (
            <Notice title={`${result.ambiguous_total} recursos que ven varias identidades`}>
              <p className="mb-3">
                Puede ser normal (recursos compartidos) o justamente una falla de acceso en el listado. Asigna
                cada uno a su dueño o ignóralo.
              </p>
              <ul className="flex flex-col gap-2">
                {pending.map((a) => {
                  const key = `${a.resource_type}:${a.value}`;
                  return (
                    <li key={key} className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm break-all">
                        {a.resource_type}: {a.value}
                      </span>
                      <label className="sr-only" htmlFor={`owner-${key}`}>
                        Dueño de {a.value}
                      </label>
                      <select
                        id={`owner-${key}`}
                        className="border-line-strong bg-surface h-8 rounded-[var(--radius-control)] border px-2"
                        value={owner[key] ?? ""}
                        onChange={(e) => setOwner((o) => ({ ...o, [key]: e.target.value }))}
                      >
                        <option value="">Dueño…</option>
                        {identities.map((i) => (
                          <option key={i.id} value={i.id}>
                            {i.name}
                          </option>
                        ))}
                      </select>
                      <Button size="sm" disabled={!owner[key]} onClick={() => assign(a)}>
                        Asignar
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setPending((p) => p.filter((x) => x !== a))}
                      >
                        Ignorar
                      </Button>
                    </li>
                  );
                })}
              </ul>
              {assignError ? <ErrorState error={assignError} compact /> : null}
            </Notice>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
