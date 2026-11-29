"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "@/components/ui/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox, TextField } from "@/components/ui/field";
import { ErrorState, Loading, Notice } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { MODULES, moduleLabel } from "@/i18n/modules";
import { api, ApiError } from "@/lib/api/client";
import { useRuns } from "@/lib/api/queries";
import { formatDuration } from "@/lib/format";

// Límites de LimitsIn (contrato) con los valores por defecto de la API.
export const LIMITS = {
  rps: { min: 0.5, max: 20, def: 5 },
  max_requests: { min: 1, max: 5000, def: 1000 },
  max_minutes: { min: 1, max: 30, def: 15 },
};

/** Tiempo orientativo: lo que tarde menos entre el total de peticiones al ritmo dado y el máximo de minutos. */
export function estimate(rps: number, maxRequests: number, maxMinutes: number): number {
  return Math.min(maxRequests / Math.max(rps, 0.01), maxMinutes * 60);
}

const DEFAULT_MODULES = ["configuration", "authentication", "object_access"];

export function NewRun({ id }: { id: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToast();
  const runs = useRuns(id);
  const [chosen, setChosen] = useState<Set<string> | undefined>();
  const [rps, setRps] = useState(String(LIMITS.rps.def));
  const [maxRequests, setMaxRequests] = useState(String(LIMITS.max_requests.def));
  const [maxMinutes, setMaxMinutes] = useState(String(LIMITS.max_minutes.def));
  const [risk, setRisk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();

  if (runs.isPending) return <Loading />;
  if (runs.isError) return <ErrorState error={runs.error} onRetry={() => runs.refetch()} />;

  const available = runs.data.available_modules;
  const selected =
    chosen ??
    new Set(available.filter((m) => !m.risky && DEFAULT_MODULES.includes(m.name)).map((m) => m.name));
  const risky = available.filter((m) => m.risky && selected.has(m.name));
  const n = { rps: Number(rps), max_requests: Number(maxRequests), max_minutes: Number(maxMinutes) };
  const limitErrors = {
    rps: n.rps >= LIMITS.rps.min && n.rps <= LIMITS.rps.max ? undefined : "Entre 0,5 y 20.",
    max_requests:
      Number.isInteger(n.max_requests) && n.max_requests >= 1 && n.max_requests <= 5000
        ? undefined
        : "Entre 1 y 5000.",
    max_minutes:
      Number.isInteger(n.max_minutes) && n.max_minutes >= 1 && n.max_minutes <= 30
        ? undefined
        : "Entre 1 y 30.",
  };
  const valid =
    selected.size > 0 && !Object.values(limitErrors).some(Boolean) && (risky.length === 0 || risk);

  function toggle(name: string, on: boolean) {
    const next = new Set(selected);
    if (on) next.add(name);
    else next.delete(name);
    setChosen(next);
    // La confirmación de riesgo es de esta ejecución y de esta selección: se vuelve a pedir.
    setRisk(false);
  }

  async function launch() {
    setBusy(true);
    setError(undefined);
    try {
      const { data } = await api.POST("/projects/{project_id}/runs", {
        params: { path: { project_id: id } },
        body: { modules: [...selected], limits: n, confirm_risk: risky.length > 0 && risk },
      });
      await qc.invalidateQueries({ queryKey: ["project", id] });
      toast({ title: `Ejecución #${data!.number} lanzada`, tone: "ok" });
      router.push(`/proyectos/${id}/ejecuciones/${data!.number}`);
    } catch (e) {
      if (e instanceof ApiError && e.code === "unknown_modules") await runs.refetch();
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main id="contenido" className="flex max-w-4xl flex-col gap-8">
      <p>
        <Link href={`/proyectos/${id}/ejecuciones`}>← Ejecuciones</Link>
      </p>
      <h1 className="text-3xl font-extrabold">Nueva ejecución</h1>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-xl font-bold">Módulos</legend>
        {available.map((m) => {
          const info = MODULES[m.name];
          return (
            <div key={m.name} className="border-line bg-surface rounded-[var(--radius-panel)] border p-4">
              <Checkbox
                label={
                  <span className="inline-flex flex-wrap items-center gap-2">
                    {moduleLabel(m.name)}
                    {info ? <span className="text-ink-soft text-sm font-normal">{info.owasp}</span> : null}
                    {m.risky ? <Badge tone="warn">Puede escribir o cargar tu API</Badge> : null}
                  </span>
                }
                hint={
                  info ? (
                    <>
                      {info.what}
                      {info.needs ? <span className="block">Necesita: {info.needs}</span> : null}
                    </>
                  ) : undefined
                }
                checked={selected.has(m.name)}
                onChange={(e) => toggle(m.name, e.target.checked)}
              />
            </div>
          );
        })}
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-xl font-bold">Límites</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField
            label="Peticiones por segundo"
            type="number"
            step="0.5"
            min={LIMITS.rps.min}
            max={LIMITS.rps.max}
            value={rps}
            onChange={(e) => setRps(e.target.value)}
            error={limitErrors.rps}
          />
          <TextField
            label="Peticiones como máximo"
            type="number"
            min={1}
            max={5000}
            value={maxRequests}
            onChange={(e) => setMaxRequests(e.target.value)}
            error={limitErrors.max_requests}
          />
          <TextField
            label="Minutos como máximo"
            type="number"
            min={1}
            max={30}
            value={maxMinutes}
            onChange={(e) => setMaxMinutes(e.target.value)}
            error={limitErrors.max_minutes}
          />
        </div>
        {!Object.values(limitErrors).some(Boolean) ? (
          <p className="text-ink-soft">
            Como mucho, unos {formatDuration(estimate(n.rps, n.max_requests, n.max_minutes))}.
          </p>
        ) : null}
      </fieldset>

      {risky.length > 0 ? (
        <Notice tone="warn" title="Módulos que pueden escribir o cargar tu API">
          <p className="mb-3">
            {risky.map((m) => moduleLabel(m.name)).join(", ")}: úsalos sobre un entorno de pruebas. La
            confirmación vale solo para esta ejecución.
          </p>
          <Checkbox
            label="Entiendo que estos módulos pueden escribir o cargar mi API"
            checked={risk}
            onChange={(e) => setRisk(e.target.checked)}
          />
        </Notice>
      ) : null}

      {error ? <ErrorState error={error} compact /> : null}
      <div>
        <Button variant="primary" busy={busy} disabled={!valid} onClick={launch}>
          Lanzar la ejecución
        </Button>
      </div>
    </main>
  );
}
