import { PolicyScreen } from "./policy";

export const metadata = { title: "Política" };

export default async function Page({ params }: PageProps<"/proyectos/[id]/politica">) {
  const { id } = await params;
  return <PolicyScreen id={id} />;
}
