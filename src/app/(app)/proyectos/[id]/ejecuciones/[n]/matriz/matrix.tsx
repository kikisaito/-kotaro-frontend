"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "@/components/ui/link";
import { useMemo, useState } from "react";
import { VerdictBadge } from "@/components/ui/badge";
import { cn } from "@/components/ui/cn";
import { CodeBlock, Endpoint } from "@/components/ui/code";
import { Dialog } from "@/components/ui/dialog";
import { Select } from "@/components/ui/field";
import { ErrorState, Loading } from "@/components/ui/states";
import { VERDICT } from "@/i18n/labels";
import { moduleLabel } from "@/i18n/modules";
import { api } from "@/lib/api/client";
import { keys } from "@/lib/api/queries";
import type { Matrix } from "@/lib/api/types";

type Cell = Matrix["cells"][number];

// La matriz identidad × operación: una tabla real (con encabezados de fila y de
// columna) para que se lea con lector de pantalla. Cada celda resume los veredictos
// por módulo; al abrirla se ven la variante, lo esperado y lo observado.

const MARK: Record<string, string> = { pass: "✓", fail: "✗", skipped: "–", error: "!" };
const TONE: Record<string, string> = {
  pass: "text-ok",
  fail: "text-danger font-bold",
  skipped: "text-ink-soft",
  error: "text-warn",
};

export function cellKey(op: string | null, identity: string) {
  return `${op ?? "-"}|${identity}`;
}

export function MatrixScreen({ id, n }: { id: string; n: number }) {
  const q = useQuery({
    queryKey: keys.matrix(id, n),
    queryFn: async () =>
      (
        await api.GET("/projects/{project_id}/runs/{number}/matrix", {
          params: { path: { project_id: id, number: n } },
        })
      ).data!,
  });
  const [module, setModule] = useState("");
  const [verdict, setVerdict] = useState("");
  const [open, setOpen] = useState<Cell[]>();

  const byCell = useMemo(() => {
    const m = new Map<string, Cell[]>();
    for (const c of q.data?.cells ?? []) {
      if (module && c.module !== module) continue;
      if (verdict && c.verdict !== verdict) continue;
      const k = cellKey(c.operation_id, c.identity_id);
      m.set(k, [...(m.get(k) ?? []), c]);
    }
    return m;
  }, [q.data, module, verdict]);

  if (q.isPending) return <Loading label="Cargando la matriz…" />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const m = q.data;
  const modules = [...new Set(m.cells.map((c) => c.module))];
  const ops = m.operations.filter((o) => m.identities.some((i) => byCell.has(cellKey(o.id, i.id))));
  const global = m.identities.filter((i) => byCell.has(cellKey(null, i.id)));

  return (
    <main id="contenido" className="flex flex-col gap-6">
      <p>
        <Link href={`/proyectos/${id}/ejecuciones/${n}`}>← Ejecución #{n}</Link>
      </p>
      <h1 className="text-3xl font-extrabold">Matriz de la ejecución #{n}</h1>
      <p className="flex flex-wrap gap-4">
        {(["pass", "fail", "skipped", "error"] as const).map((v) => (
          <span key={v} className="flex items-center gap-2">
            <VerdictBadge value={v} /> <strong className="tabular-nums">{m.totals[v]}</strong>
          </span>
        ))}
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <Select label="Módulo" value={module} onChange={(e) => setModule(e.target.value)}>
          <option value="">Todos</option>
          {modules.map((x) => (
            <option key={x} value={x}>
              {moduleLabel(x)}
            </option>
          ))}
        </Select>
        <Select label="Veredicto" value={verdict} onChange={(e) => setVerdict(e.target.value)}>
          <option value="">Todos</option>
          {Object.entries(VERDICT).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </Select>
      </div>
      <p className="text-ink-soft text-sm">
        ✓ pasa · ✗ falla · – omitida · ! error. Cada celda resume sus módulos; ábrela para ver qué se probó.
      </p>

      <div
        tabIndex={0}
        role="region"
        aria-label="Matriz identidad por operación"
        className="border-line max-h-[70vh] overflow-auto rounded-[var(--radius-panel)] border"
      >
        <table className="bg-surface border-collapse text-left text-sm">
          <caption className="sr-only">Veredictos por operación (filas) e identidad (columnas)</caption>
          <thead className="bg-surface-2 sticky top-0 z-10">
            <tr>
              <th scope="col" className="bg-surface-2 sticky left-0 z-20 px-3 py-2">
                Operación
              </th>
              {m.identities.map((i) => (
                <th key={i.id} scope="col" className="px-3 py-2 whitespace-nowrap">
                  {i.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {global.length ? (
              <MatrixRow
                label={<span className="font-semibold">Toda la API</span>}
                opId={null}
                m={m}
                byCell={byCell}
                onOpen={setOpen}
              />
            ) : null}
            {ops.map((o) => (
              <MatrixRow
                key={o.id}
                label={<Endpoint method={o.method} path={o.path} />}
                opId={o.id}
                m={m}
                byCell={byCell}
                onOpen={setOpen}
              />
            ))}
          </tbody>
        </table>
      </div>

      {open ? (
        <Dialog open onOpenChange={(o) => !o && setOpen(undefined)} title="Detalle de la celda">
          <ul className="flex flex-col gap-4">
            {open.map((c, i) => (
              <li key={i} className="flex flex-col gap-2">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  <VerdictBadge value={c.verdict} /> {moduleLabel(c.module)}
                  {c.variant ? (
                    <code className="text-ink-soft font-mono text-sm font-normal">{c.variant}</code>
                  ) : null}
                </p>
                {c.expected ? <CodeBlock label="Lo esperado" value={c.expected} copy={false} /> : null}
                {c.observed ? <CodeBlock label="Lo observado" value={c.observed} copy={false} /> : null}
              </li>
            ))}
          </ul>
        </Dialog>
      ) : null}
    </main>
  );
}

function MatrixRow({
  label,
  opId,
  m,
  byCell,
  onOpen,
}: {
  label: React.ReactNode;
  opId: string | null;
  m: Matrix;
  byCell: Map<string, Cell[]>;
  onOpen: (c: Cell[]) => void;
}) {
  return (
    <tr className="border-line border-t">
      <th scope="row" className="bg-surface sticky left-0 px-3 py-2 font-normal">
        {label}
      </th>
      {m.identities.map((i) => {
        const cells = byCell.get(cellKey(opId, i.id)) ?? [];
        if (cells.length === 0) {
          return (
            <td key={i.id} className="text-ink-soft px-3 py-2">
              <span className="sr-only">Sin pruebas</span>
            </td>
          );
        }
        const summary = cells
          .map((c) => `${moduleLabel(c.module)}: ${VERDICT[c.verdict]?.label ?? c.verdict}`)
          .join(", ");
        return (
          <td key={i.id} className="px-1 py-1">
            <button
              type="button"
              onClick={() => onOpen(cells)}
              aria-label={summary}
              className="hover:bg-surface-2 flex w-full flex-wrap gap-1 rounded-[var(--radius-control)] px-2 py-1"
            >
              {cells.map((c, k) => (
                <span key={k} aria-hidden="true" className={cn("font-mono", TONE[c.verdict])}>
                  {MARK[c.verdict] ?? "?"}
                </span>
              ))}
            </button>
          </td>
        );
      })}
    </tr>
  );
}
