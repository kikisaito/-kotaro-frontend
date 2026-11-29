import { FindingsScreen } from "./findings";

export const metadata = { title: "Hallazgos" };

export default async function Page({ params }: PageProps<"/proyectos/[id]/hallazgos">) {
  const { id } = await params;
  return <FindingsScreen id={id} />;
}
