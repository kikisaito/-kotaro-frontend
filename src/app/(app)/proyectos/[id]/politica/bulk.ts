import type { Operation, Policy } from "@/lib/api/types";
import { POLICIES } from "@/lib/api/types";

// «Confirmar la sugerida» en bloque: el endpoint aplica una sola política a la vez,
// así que se agrupan por la sugerida. Las de propiedad necesitan owner_field y no
// se pueden confirmar en bloque sin él: se devuelven aparte. Función pura (probada).

export type BulkPlan = {
  groups: { policy: Policy; ids: string[] }[];
  needOwner: Operation[];
  noSuggestion: Operation[];
};

export function planConfirmSuggested(ops: Operation[]): BulkPlan {
  const byPolicy = new Map<Policy, string[]>();
  const needOwner: Operation[] = [];
  const noSuggestion: Operation[] = [];
  for (const op of ops) {
    const s = op.suggested_policy as Policy | null;
    if (!s || !POLICIES.includes(s)) {
      noSuggestion.push(op);
    } else if ((s === "owner_only" || s === "owner_or_admin") && !op.owner_field) {
      needOwner.push(op);
    } else {
      byPolicy.set(s, [...(byPolicy.get(s) ?? []), op.id]);
    }
  }
  return {
    groups: [...byPolicy.entries()].map(([policy, ids]) => ({ policy, ids })),
    needOwner,
    noSuggestion,
  };
}
