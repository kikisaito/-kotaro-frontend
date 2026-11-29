import { RunsScreen } from "./runs";

export const metadata = { title: "Ejecuciones" };

export default async function Page({ params }: PageProps<"/proyectos/[id]/ejecuciones">) {
  const { id } = await params;
  return <RunsScreen id={id} />;
}
