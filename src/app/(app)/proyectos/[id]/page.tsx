import { ProjectSummary } from "./summary";

export const metadata = { title: "Proyecto" };

export default async function Page({ params }: PageProps<"/proyectos/[id]">) {
  const { id } = await params;
  return <ProjectSummary id={id} />;
}
