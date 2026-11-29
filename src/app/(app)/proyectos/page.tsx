import { Empty } from "@/components/ui/states";

// Provisional (fase 3): la lista de proyectos llega en la fase 4.
export const metadata = { title: "Proyectos" };

export default function Page() {
  return (
    <main id="contenido" className="flex flex-col gap-6">
      <h1 className="text-3xl font-extrabold">Proyectos</h1>
      <Empty title="Todavía no tienes proyectos">Registra tu API, demuestra que es tuya y audítala.</Empty>
    </main>
  );
}
