import { Endpoint } from "@/components/ui/code";
import { ErrorState, Notice } from "@/components/ui/states";
import { errorMessage } from "@/i18n/errors";
import { CONTRACT_REASONS, CONTRACT_WARNINGS, DESTINATION_REASONS, reasonText } from "@/i18n/reasons";
import { ApiError } from "@/lib/api/problem";
import type { ContractVersionDetail } from "@/lib/api/types";

// Piezas compartidas por la importación y el detalle de una versión.

type Diff = ContractVersionDetail["diff"];

function splitOp(s: string): { method: string; path: string } {
  const at = s.indexOf(" ");
  return at > 0 ? { method: s.slice(0, at), path: s.slice(at + 1) } : { method: "", path: s };
}

export function DiffView({ diff }: { diff: Diff }) {
  const groups: { key: keyof Diff; title: string; tone: string }[] = [
    { key: "added", title: "Añadidas", tone: "text-ok" },
    { key: "modified", title: "Modificadas", tone: "text-warn" },
    { key: "removed", title: "Retiradas", tone: "text-danger" },
  ];
  if (groups.every((g) => diff[g.key].length === 0)) {
    return <p className="text-ink-soft">Sin cambios en las operaciones respecto a la versión anterior.</p>;
  }
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {groups.map((g) => (
        <section key={g.key} aria-label={g.title} className="flex flex-col gap-2">
          <h3 className={`font-bold ${g.tone}`}>
            {g.title} ({diff[g.key].length})
          </h3>
          {diff[g.key].length === 0 ? (
            <p className="text-ink-soft text-sm">Ninguna.</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {diff[g.key].map((s) => {
                const o = splitOp(s);
                return (
                  <li key={s}>
                    <Endpoint method={o.method} path={o.path} />
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ))}
      {diff.removed.length > 0 ? (
        <p className="text-ink-soft text-sm md:col-span-3">
          Las operaciones retiradas conservan su política por si vuelven, y sus hallazgos abiertos se
          cerraron.
        </p>
      ) : null}
    </div>
  );
}

type Warning = { code?: unknown; message?: unknown };

export function WarningsView({ warnings }: { warnings: unknown[] }) {
  if (warnings.length === 0) return null;
  return (
    <Notice tone="warn" title={`${warnings.length} aviso${warnings.length === 1 ? "" : "s"} (no bloquean)`}>
      <ul className="flex list-disc flex-col gap-1 pl-5">
        {(warnings as Warning[]).slice(0, 50).map((w, i) => {
          const code = typeof w.code === "string" ? w.code : "";
          return (
            <li key={i}>
              {CONTRACT_WARNINGS[code] ?? "Aviso"}
              {typeof w.message === "string" ? (
                <span className="text-ink-soft"> ({w.message.slice(0, 300)})</span>
              ) : null}
            </li>
          );
        })}
      </ul>
    </Notice>
  );
}

/** Error de importación: el motivo concreto (yaml_alias, Swagger 2…) antes que el genérico. */
export function ImportError({ error }: { error: unknown }) {
  if (error instanceof ApiError) {
    const reason = error.detail("reason");
    const map =
      error.code === "invalid_contract"
        ? CONTRACT_REASONS
        : error.code === "destination_not_allowed"
          ? DESTINATION_REASONS
          : undefined;
    if (map) {
      const line = error.details.line;
      return (
        <ErrorState error={error} compact>
          <p>
            {reasonText(map, reason, errorMessage(error.code, error.status))}
            {typeof line === "number" ? ` (línea ${line})` : ""}
          </p>
        </ErrorState>
      );
    }
  }
  return <ErrorState error={error} compact />;
}
