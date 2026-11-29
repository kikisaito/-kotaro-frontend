import type { Policy } from "@/lib/api/types";

// Las 5 plantillas de política (docs/plataforma/api.md, fase 4 del backend).

export const POLICY_INFO: Record<Policy, { label: string; help: string; owner: boolean }> = {
  public: {
    label: "Pública",
    help: "Cualquiera puede llamarla, incluso sin sesión.",
    owner: false,
  },
  authenticated: {
    label: "Con sesión",
    help: "Basta con cualquier sesión válida.",
    owner: false,
  },
  owner_only: {
    label: "Solo el dueño",
    help: "Cada identidad solo ve o cambia sus propios recursos. Kotaro prueba que una no llegue a los de otra (BOLA).",
    owner: true,
  },
  owner_or_admin: {
    label: "El dueño o administración",
    help: "Como «solo el dueño», pero la administración puede con todo.",
    owner: true,
  },
  admin_only: {
    label: "Solo administración",
    help: "Solo un rol de administración. Kotaro prueba que nadie más pueda ejecutarla (BFLA).",
    owner: false,
  },
};

export function policyLabel(p: string | null | undefined): string {
  if (!p) return "Sin confirmar";
  return POLICY_INFO[p as Policy]?.label ?? `Otra (${p})`;
}
