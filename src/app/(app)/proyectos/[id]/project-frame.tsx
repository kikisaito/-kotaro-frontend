"use client";

import type { ReactNode } from "react";
import { ProjectRail } from "@/components/layout/project-rail";
import { ErrorState, Loading } from "@/components/ui/states";
import { useIdentities, useOperations, useProject } from "@/lib/api/queries";
import { ApiError } from "@/lib/api/problem";
import { projectSteps } from "./steps";

/** Marco de todas las pantallas de un proyecto: el recorrido a la izquierda, la pantalla a la derecha. */
export function ProjectFrame({ id, children }: { id: string; children: ReactNode }) {
  const project = useProject(id);
  const ops = useOperations(id);
  const identities = useIdentities(id);

  if (project.isPending) return <Loading label="Cargando el proyecto…" />;
  if (project.isError) {
    const notFound = project.error instanceof ApiError && project.error.status === 404;
    return (
      <main id="contenido" className="flex flex-col gap-4">
        <h1 className="text-3xl font-extrabold">{notFound ? "Proyecto no encontrado" : "Proyecto"}</h1>
        <ErrorState error={project.error} onRetry={notFound ? undefined : () => project.refetch()} />
      </main>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[17rem_1fr]">
      <aside>
        <ProjectRail
          projectId={id}
          name={project.data.name}
          steps={projectSteps(project.data, ops.data, identities.data?.items)}
        />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
