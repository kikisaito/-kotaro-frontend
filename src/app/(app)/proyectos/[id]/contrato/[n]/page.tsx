import { notFound } from "next/navigation";
import { ContractVersionScreen } from "./version";

export const metadata = { title: "Versión del contrato" };

export default async function Page({ params }: PageProps<"/proyectos/[id]/contrato/[n]">) {
  const { id, n } = await params;
  if (!/^[0-9]{1,9}$/.test(n)) notFound();
  return <ContractVersionScreen id={id} n={Number(n)} />;
}
