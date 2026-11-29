import { NewRun } from "./new-run";

export const metadata = { title: "Nueva ejecución" };

export default async function Page({ params }: PageProps<"/proyectos/[id]/ejecuciones/nueva">) {
  const { id } = await params;
  return <NewRun id={id} />;
}
