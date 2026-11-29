import type { RailStep } from "@/components/layout/project-rail";
import type { Identity, OperationList, Project } from "@/lib/api/types";

// El estado de cada paso del recorrido, a partir de lo que dice la API. Función
// pura: se prueba sin pantalla (tests/unit/steps.test.ts).

export function projectSteps(
  project: Project,
  ops: OperationList | undefined,
  identities: Identity[] | undefined,
): RailStep[] {
  const verified = project.verification.status === "verified";
  const total = ops?.summary.total ?? 0;
  const confirmed = ops?.summary.confirmed ?? 0;
  const people = (identities ?? []).filter((i) => !i.anonymous && i.status !== "deleted");
  const withResources = people.filter((i) => i.resources > 0).length;
  const last = project.summary.last_run;
  const open = project.summary.open_findings.total;

  return [
    {
      slug: "verificacion",
      label: "Verificar",
      state: verified ? "done" : "current",
      note: verified ? undefined : "Demuestra que la API es tuya",
    },
    {
      slug: "contrato",
      label: "Contrato",
      state: total > 0 ? "done" : verified ? "current" : "todo",
      note: total > 0 ? `${total} operaciones` : undefined,
    },
    {
      slug: "politica",
      label: "Política",
      state: total === 0 ? "todo" : confirmed === total ? "done" : "current",
      note: total > 0 && confirmed < total ? `${confirmed} de ${total} confirmadas` : undefined,
    },
    {
      slug: "identidades",
      label: "Identidades",
      state: people.length === 0 ? (total > 0 ? "current" : "todo") : "done",
      note: people.length > 0 && withResources < 2 ? "Acceso a objetos necesita dos con recursos" : undefined,
    },
    {
      slug: "ejecuciones",
      label: "Ejecutar",
      state:
        !verified || confirmed === 0
          ? "blocked"
          : last?.status === "running" || last?.status === "queued"
            ? "current"
            : last?.status === "completed"
              ? "done"
              : "todo",
      note: !verified
        ? "Verifica la API primero"
        : confirmed === 0
          ? "Confirma la política primero"
          : undefined,
    },
    {
      slug: "hallazgos",
      label: "Hallazgos",
      state: project.summary.concluded ? "done" : last ? (open > 0 ? "current" : "todo") : "todo",
      note: open > 0 ? `${open} abiertos` : project.summary.concluded ? "Proyecto concluido" : undefined,
    },
  ];
}
