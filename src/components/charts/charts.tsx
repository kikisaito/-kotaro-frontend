import type { ReactNode } from "react";
import { formatNumber } from "@/lib/format";

// Gráficas mínimas del panel de administración (fase 10), en SVG propio:
// - Atributos de presentación (fill, width…), nunca `style`: la CSP sin
//   'unsafe-inline' no las bloquea, ni en el HTML del servidor.
// - Una serie por gráfica (pequeños múltiplos): sin leyenda ni paleta categórica; el
//   título nombra la serie y el color es el del sello.
// - Cada marca lleva <title> (tooltip del navegador y nombre accesible), los valores
//   van como texto en tinta (no en el color de la serie) y hay una tabla equivalente.

/** Barras horizontales con su etiqueta y su valor como texto. */
export function BarList({
  title,
  rows,
  tone = "var(--stamp)",
}: {
  title: string;
  rows: { label: ReactNode; key: string; value: number; tone?: string }[];
  tone?: string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="font-bold">{title}</figcaption>
      {rows.length === 0 ? (
        <p className="text-ink-soft text-sm">Sin datos en el periodo.</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {rows.map((r) => (
            <li
              key={r.key}
              className="grid grid-cols-[minmax(7rem,12rem)_1fr_auto] items-center gap-3 text-sm"
            >
              <span className="truncate">{r.label}</span>
              <svg viewBox="0 0 100 10" preserveAspectRatio="none" className="h-3 w-full" aria-hidden="true">
                <rect x="0" y="0" width="100" height="10" rx="2" fill="var(--surface-2)" />
                <rect
                  x="0"
                  y="0"
                  width={Math.max(1.5, (r.value / max) * 100)}
                  height="10"
                  rx="2"
                  fill={r.tone ?? tone}
                >
                  <title>{`${r.key}: ${r.value}`}</title>
                </rect>
              </svg>
              <span className="font-semibold tabular-nums">{formatNumber(r.value)}</span>
            </li>
          ))}
        </ul>
      )}
    </figure>
  );
}

/** Columnas por día de una sola métrica, con el máximo y el rango de fechas como referencia. */
export function DailyColumns({
  title,
  points,
}: {
  title: string;
  points: { date: string; value: number }[];
}) {
  const max = Math.max(1, ...points.map((p) => p.value));
  const total = points.reduce((s, p) => s + p.value, 0);
  const n = Math.max(points.length, 1);
  const gap = 0.25;
  const w = 1 - gap;
  return (
    <figure className="border-line bg-surface flex flex-col gap-2 rounded-[var(--radius-panel)] border p-4">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="font-bold">{title}</span>
        <span className="text-ink-soft text-sm">
          Total <strong className="text-ink tabular-nums">{formatNumber(total)}</strong> · máx.{" "}
          {formatNumber(max)}/día
        </span>
      </figcaption>
      <svg
        viewBox={`0 0 ${n} 40`}
        preserveAspectRatio="none"
        className="h-24 w-full"
        role="img"
        aria-label={`${title}: ${formatNumber(total)} en ${points.length} días`}
      >
        <line
          x1="0"
          y1="40"
          x2={n}
          y2="40"
          stroke="var(--line-strong)"
          strokeWidth="0.3"
          vectorEffect="non-scaling-stroke"
        />
        {points.map((p, i) => {
          const h = (p.value / max) * 38;
          return (
            <rect
              key={p.date}
              x={i + gap / 2}
              y={40 - h}
              width={w}
              height={Math.max(h, p.value ? 0.8 : 0)}
              fill="var(--stamp)"
            >
              <title>{`${p.date}: ${p.value}`}</title>
            </rect>
          );
        })}
      </svg>
      <div className="text-ink-soft flex justify-between text-xs">
        <span>{points[0]?.date ?? ""}</span>
        <span>{points.at(-1)?.date ?? ""}</span>
      </div>
    </figure>
  );
}
