"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/toast";
import { api, ApiError } from "@/lib/api/client";
import { keys } from "@/lib/api/queries";
import { ProjectForm } from "../project-form";

export function NewProject() {
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToast();
  return (
    <ProjectForm
      submitLabel="Crear proyecto"
      onSubmit={async (v) => {
        try {
          const { data } = await api.POST("/projects", {
            body: { name: v.name, description: v.description || null, base_url: v.base_url },
          });
          await qc.invalidateQueries({ queryKey: keys.projects });
          toast({ title: "Proyecto creado", tone: "ok" });
          router.push(`/proyectos/${data!.id}/verificacion`);
        } catch (e) {
          // Términos nuevos desde que entró: a aceptarlos y de vuelta aquí.
          if (e instanceof ApiError && (e.code === "terms_required" || e.code === "terms_outdated")) {
            router.push("/terminos?volver=/proyectos/nuevo");
            return;
          }
          throw e;
        }
      }}
    />
  );
}
