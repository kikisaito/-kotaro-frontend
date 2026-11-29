import { ResourcesScreen } from "./resources";

export const metadata = { title: "Recursos" };

export default async function Page({ params }: PageProps<"/proyectos/[id]/identidades/[iid]">) {
  const { id, iid } = await params;
  return <ResourcesScreen id={id} identityId={iid} />;
}
