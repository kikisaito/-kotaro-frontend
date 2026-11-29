import { notFound } from "next/navigation";
import { MatrixScreen } from "./matrix";

export const metadata = { title: "Matriz" };

export default async function Page({ params }: PageProps<"/proyectos/[id]/ejecuciones/[n]/matriz">) {
  const { id, n } = await params;
  if (!/^[0-9]{1,9}$/.test(n)) notFound();
  return <MatrixScreen id={id} n={Number(n)} />;
}
