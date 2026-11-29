"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { BarList, DailyColumns } from "@/components/charts/charts";
import { SeverityBadge } from "@/components/ui/badge";
import { Select } from "@/components/ui/field";
import { ErrorState, Loading } from "@/components/ui/states";
import { Table, Td, THead, Th } from "@/components/ui/table";
import { moduleLabel } from "@/i18n/modules";
import { api } from "@/lib/api/client";
import type { AdminStats } from "@/lib/api/types";
import { formatNumber } from "@/lib/format";

const DAILY: { key: string; label: string }[] = [
  { key: "new_users", label: "Cuentas nuevas" },
  { key: "projects_created", label: "Proyectos creados" },
  { key: "runs_started", label: "Ejecuciones iniciadas" },
];
const SEVERITIES = ["critical", "high", "medium", "low", "info"] as const;

/** Suma los hallazgos por una clave (módulo, OWASP o severidad). Pura, probada. */
export function sumBy(findings: AdminStats["findings"], key: "module" | "owasp" | "severity") {
  const m = new Map<string, number>();
  for (const f of findings) m.set(f[key], (m.get(f[key]) ?? 0) + f.detected);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

/** Media de días hasta resolver, ponderada por resueltos. */
export function avgDaysToResolve(findings: AdminStats["findings"]): number | undefined {
  let days = 0;
  let n = 0;
  for (const f of findings) {
    if (f.avg_days_to_resolve !== null && f.resolved > 0) {
      days += f.avg_days_to_resolve * f.resolved;
      n += f.resolved;
    }
  }
  return n ? days / n : undefined;
}

export function Stats() {
  const [days, setDays] = useState(30);
  const q = useQuery({
    queryKey: ["admin", "stats", days],
    queryFn: async () => (await api.GET("/admin/stats", { params: { query: { days } } })).data!,
  });

  return (
    <main id="contenido" className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-extrabold">Estadísticas</h1>
          <p className="text-ink-soft max-w-prose">
            Métricas anónimas de la plataforma: sin datos de ningún proyecto.
          </p>
        </div>
        <Select label="Periodo" value={String(days)} onChange={(e) => setDays(Number(e.target.value))}>
          <option value="7">Últimos 7 días</option>
          <option value="30">Últimos 30 días</option>
          <option value="90">Últimos 90 días</option>
        </Select>
      </div>
      {q.isPending ? (
        <Loading label="Cargando estadísticas…" />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <StatsBody s={q.data} />
      )}
    </main>
  );
}

function StatsBody({ s }: { s: AdminStats }) {
  const t = s.totals;
  const findings = s.findings;
  const detected = findings.reduce((a, f) => a + f.detected, 0);
  const resolved = findings.reduce((a, f) => a + f.resolved, 0);
  const regressions = findings.reduce((a, f) => a + f.regressions, 0);
  const avg = avgDaysToResolve(findings);
  const bySeverity = new Map(sumBy(findings, "severity"));

  return (
    <>
      <section aria-labelledby="totales" className="flex flex-col gap-3">
        <h2 id="totales" className="text-xl font-bold">
          Desde {s.since}
        </h2>
        <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            ["Cuentas nuevas", t.new_users],
            ["Proyectos creados", t.projects_created],
            ["Ejecuciones", t.runs_started],
            ["Hallazgos detectados", detected],
          ].map(([label, v]) => (
            <div key={label} className="border-line bg-surface rounded-[var(--radius-panel)] border p-4">
              <dt className="text-ink-soft text-sm">{label}</dt>
              <dd className="text-3xl font-extrabold tabular-nums">{formatNumber(v as number)}</dd>
            </div>
          ))}
        </dl>
        <p className="text-ink-soft text-sm">
          {formatNumber(t.deleted_accounts)} cuentas borradas · {formatNumber(t.runs_cancelled)} ejecuciones
          canceladas · {formatNumber(t.runs_failed)} fallidas · {formatNumber(resolved)} hallazgos resueltos ·{" "}
          {formatNumber(regressions)} regresiones
          {avg !== undefined ? ` · ${avg.toFixed(1)} días de media hasta resolver` : ""}
        </p>
      </section>

      <section aria-labelledby="actividad" className="flex flex-col gap-3">
        <h2 id="actividad" className="text-xl font-bold">
          Actividad diaria
        </h2>
        <div className="grid gap-4 lg:grid-cols-3">
          {DAILY.map((d) => (
            <DailyColumns
              key={d.key}
              title={d.label}
              points={s.daily.map((p) => ({
                date: p.date,
                value: Number((p as Record<string, unknown>)[d.key] ?? 0),
              }))}
            />
          ))}
        </div>
        <details>
          <summary className="cursor-pointer font-semibold">Ver los datos diarios</summary>
          <Table caption="Actividad diaria" className="mt-3">
            <THead>
              <tr>
                <Th>Día</Th>
                {DAILY.map((d) => (
                  <Th key={d.key}>{d.label}</Th>
                ))}
              </tr>
            </THead>
            <tbody>
              {s.daily.map((p) => (
                <tr key={p.date}>
                  <Td>{p.date}</Td>
                  {DAILY.map((d) => (
                    <Td key={d.key} className="tabular-nums">
                      {formatNumber(Number((p as Record<string, unknown>)[d.key] ?? 0))}
                    </Td>
                  ))}
                </tr>
              ))}
            </tbody>
          </Table>
        </details>
      </section>

      <section aria-labelledby="hallazgos" className="grid gap-8 lg:grid-cols-3">
        <h2 id="hallazgos" className="sr-only">
          Hallazgos
        </h2>
        <BarList
          title="Por severidad"
          rows={SEVERITIES.map((sev) => ({
            key: sev,
            label: <SeverityBadge value={sev} />,
            value: bySeverity.get(sev) ?? 0,
            tone: `var(--sev-${sev})`,
          }))}
        />
        <BarList
          title="Por módulo"
          rows={sumBy(findings, "module").map(([k, v]) => ({ key: k, label: moduleLabel(k), value: v }))}
        />
        <BarList
          title="Por riesgo OWASP"
          rows={sumBy(findings, "owasp").map(([k, v]) => ({ key: k, label: k, value: v }))}
        />
      </section>

      <details>
        <summary className="cursor-pointer font-semibold">
          Ver los hallazgos por módulo, OWASP y severidad
        </summary>
        <Table caption="Hallazgos por módulo, OWASP y severidad" className="mt-3">
          <THead>
            <tr>
              <Th>Módulo</Th>
              <Th>OWASP</Th>
              <Th>Severidad</Th>
              <Th>Detectados</Th>
              <Th>Resueltos</Th>
              <Th>Días hasta resolver</Th>
              <Th>Regresiones</Th>
            </tr>
          </THead>
          <tbody>
            {findings.map((f, i) => (
              <tr key={i}>
                <Td>{moduleLabel(f.module)}</Td>
                <Td>{f.owasp}</Td>
                <Td>
                  <SeverityBadge value={f.severity} />
                </Td>
                <Td className="tabular-nums">{f.detected}</Td>
                <Td className="tabular-nums">{f.resolved}</Td>
                <Td className="tabular-nums">{f.avg_days_to_resolve?.toFixed(1) ?? "—"}</Td>
                <Td className="tabular-nums">{f.regressions}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </details>
    </>
  );
}
