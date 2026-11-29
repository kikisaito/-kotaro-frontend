import { IdentitiesScreen } from "./identities";

export const metadata = { title: "Identidades" };

export default async function Page({ params }: PageProps<"/proyectos/[id]/identidades">) {
  const { id } = await params;
  return <IdentitiesScreen id={id} />;
}
