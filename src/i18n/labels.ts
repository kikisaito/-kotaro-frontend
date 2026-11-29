// Nombres visibles de los enums de la API. Un valor que no esté aquí se muestra
// como «otro» y nunca rompe la pantalla (regla D2).

export type Tone =
  "critical" | "high" | "medium" | "low" | "info" | "ok" | "warn" | "danger" | "stamp" | "neutral";

type Entry = { label: string; tone: Tone };

export const SEVERITY: Record<string, Entry> = {
  critical: { label: "Crítica", tone: "critical" },
  high: { label: "Alta", tone: "high" },
  medium: { label: "Media", tone: "medium" },
  low: { label: "Baja", tone: "low" },
  info: { label: "Informativa", tone: "info" },
};

export const FINDING_STATUS: Record<string, Entry> = {
  new: { label: "Nuevo", tone: "danger" },
  persistent: { label: "Persistente", tone: "warn" },
  regression: { label: "Regresión", tone: "danger" },
  resolved: { label: "Resuelto", tone: "ok" },
  accepted: { label: "Aceptado", tone: "stamp" },
};

export const RUN_STATUS: Record<string, Entry> = {
  queued: { label: "En cola", tone: "neutral" },
  running: { label: "En curso", tone: "stamp" },
  completed: { label: "Completada", tone: "ok" },
  cancelled: { label: "Cancelada", tone: "warn" },
  failed: { label: "Fallida", tone: "danger" },
};

export const VERDICT: Record<string, Entry> = {
  pass: { label: "Pasa", tone: "ok" },
  fail: { label: "Falla", tone: "danger" },
  skipped: { label: "Omitida", tone: "neutral" },
  error: { label: "Error", tone: "warn" },
};

export const VERIFICATION_STATUS: Record<string, Entry> = {
  pending: { label: "Sin verificar", tone: "warn" },
  verified: { label: "Verificado", tone: "stamp" },
};

export const UNKNOWN: Entry = { label: "Otro", tone: "neutral" };

export function entry(map: Record<string, Entry>, value: string | null | undefined): Entry & { raw: string } {
  const raw = value ?? "";
  return { ...(map[raw] ?? { ...UNKNOWN, label: raw ? `Otro (${raw.slice(0, 32)})` : UNKNOWN.label }), raw };
}
