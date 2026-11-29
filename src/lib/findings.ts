import type { Finding } from "./api/types";

// Hallazgos (fase 8): filtros en la URL y agrupación. Funciones puras, probadas.

export const FILTER_KEYS = ["status", "severity", "open", "module", "operation_id", "identity_id"] as const;
export type FilterKey = (typeof FILTER_KEYS)[number];
export type Filters = Partial<Record<FilterKey, string>>;

const LIST_KEYS = new Set<FilterKey>(["status", "severity"]);
const SAFE = /^[A-Za-z0-9_.,:-]{1,200}$/;

/** Lee los filtros de la URL: solo las claves conocidas y valores con forma razonable. */
export function readFilters(sp: URLSearchParams): Filters {
  const out: Filters = {};
  for (const k of FILTER_KEYS) {
    const v = sp.get(k);
    if (!v || !SAFE.test(v)) continue;
    if (k === "open" && v !== "true") continue;
    out[k] = LIST_KEYS.has(k) ? normalizeList(v) : v;
  }
  return out;
}

function normalizeList(v: string): string {
  return [
    ...new Set(
      v
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ]
    .sort()
    .join(",");
}

export function writeFilters(f: Filters, extra: Record<string, string> = {}): string {
  const sp = new URLSearchParams();
  for (const k of FILTER_KEYS) if (f[k]) sp.set(k, f[k]!);
  for (const [k, v] of Object.entries(extra)) if (v) sp.set(k, v);
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export function toggleInList(list: string | undefined, value: string): string | undefined {
  const items = new Set((list ?? "").split(",").filter(Boolean));
  if (items.has(value)) items.delete(value);
  else items.add(value);
  return items.size ? [...items].sort().join(",") : undefined;
}

const SEV_RANK: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };

export type FindingGroup = {
  key: string;
  findingType: string;
  rule: string | null;
  title: string;
  items: Finding[];
};

/**
 * Agrupa por `finding_type` + `rule` (en ZAP y Nuclei la regla distingue), nunca por
 * el título: dos títulos iguales de tipos distintos quedan separados, y el mismo tipo
 * con títulos distintos (uno por operación) queda junto. Guía del backend §5 (B21).
 */
export function groupFindings(items: Finding[]): FindingGroup[] {
  const groups = new Map<string, FindingGroup>();
  for (const f of items) {
    const key = `${f.finding_type}\u0000${f.rule ?? ""}`;
    let g = groups.get(key);
    if (!g) {
      g = { key, findingType: f.finding_type, rule: f.rule, title: f.title, items: [] };
      groups.set(key, g);
    }
    g.items.push(f);
  }
  const worst = (g: FindingGroup) => Math.min(...g.items.map((f) => SEV_RANK[f.severity] ?? 9));
  return [...groups.values()].sort((a, b) => worst(a) - worst(b) || b.items.length - a.items.length);
}

/** El texto que explica cada estado. «Resuelto» = se volvió a probar y no apareció. */
export const STATUS_HELP: Record<string, string> = {
  new: "Apareció en la última ejecución que evaluó esa prueba.",
  persistent: "Sigue apareciendo en ejecuciones posteriores.",
  regression: "Se había resuelto y volvió a aparecer.",
  resolved: "Se volvió a probar y ya no aparece. Si una ejecución no llegó a evaluarlo, conserva su estado.",
  accepted: "Lo aceptaste como riesgo o como falso positivo.",
};
