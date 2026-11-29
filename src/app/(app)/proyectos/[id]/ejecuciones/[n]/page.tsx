import { notFound } from "next/navigation";
import { RunScreen } from "./run";

export const metadata = { title: "Ejecución" };

export default async function Page({ params }: PageProps<"/proyectos/[id]/ejecuciones/[n]">) {
  const { id, n } = await params;
  if (!/^[0-9]{1,9}$/.test(n)) notFound();
  return <RunScreen id={id} n={Number(n)} />;
}
