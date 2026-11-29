import "server-only";
import { OPERATIONS } from "@/contract/operations.gen";
import type { OperationSpec, ParamKind } from "@/contract/types";

// Lista blanca del BFF (ADR-004): una petición solo pasa si su método y su ruta
// coinciden con una operación del contrato.

const PARAM_RE: Record<ParamKind, string> = {
  uuid: "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}",
  integer: "[0-9]{1,9}",
};

type Compiled = { op: OperationSpec; re: RegExp };

const COMPILED: readonly Compiled[] = OPERATIONS.map((op) => {
  let src = "";
  let rest = op.path;
  for (const p of op.params) {
    const token = `{${p.name}}`;
    const at = rest.indexOf(token);
    src += escape(rest.slice(0, at)) + `(${PARAM_RE[p.kind]})`;
    rest = rest.slice(at + token.length);
  }
  return { op, re: new RegExp(`^${src}${escape(rest)}$`) };
});

function escape(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export type Match = { op: OperationSpec; params: Record<string, string> };

/**
 * `path` es la ruta tal como llegó (sin decodificar), ya sin el prefijo /bff.
 * Se rechaza cualquier cosa que un servidor pudiera interpretar distinto:
 * codificaciones, `..`, `//`, barras invertidas, `;` y caracteres de control.
 */
export function matchOperation(method: string, path: string): Match | undefined {
  if (path.length > 512) return undefined;
  if (!/^\/[A-Za-z0-9/_.-]*$/.test(path)) return undefined; // sin %, ;, \, espacios ni control
  if (path.includes("//") || /(^|\/)\.\.?(\/|$)/.test(path)) return undefined;
  const m = method.toUpperCase();
  for (const { op, re } of COMPILED) {
    if (op.method !== m) continue;
    const found = re.exec(path);
    if (!found) continue;
    const params: Record<string, string> = {};
    op.params.forEach((p, i) => (params[p.name] = found[i + 1] ?? ""));
    return { op, params };
  }
  return undefined;
}

export function operationById(id: string): OperationSpec {
  const op = OPERATIONS.find((o) => o.id === id);
  if (!op) throw new Error(`operación desconocida: ${id}`);
  return op;
}

/** Solo los parámetros de query declarados por la operación, en su orden. */
export function filterQuery(op: OperationSpec, search: URLSearchParams): string {
  const out = new URLSearchParams();
  for (const name of op.query) for (const v of search.getAll(name)) out.append(name, v);
  const s = out.toString();
  return s ? `?${s}` : "";
}
