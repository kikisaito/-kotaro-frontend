import { notFound } from "next/navigation";
import { ReportScreen } from "./report";

export const metadata = { title: "Reporte" };

export default async function Page({ params }: PageProps<"/proyectos/[id]/ejecuciones/[n]/reporte">) {
  const { id, n } = await params;
  if (!/^[0-9]{1,9}$/.test(n)) notFound();
  return <ReportScreen id={id} n={Number(n)} />;
}
