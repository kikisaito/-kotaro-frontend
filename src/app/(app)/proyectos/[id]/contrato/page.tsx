import { ContractScreen } from "./contract";

export const metadata = { title: "Contrato" };

export default async function Page({ params }: PageProps<"/proyectos/[id]/contrato">) {
  const { id } = await params;
  return <ContractScreen id={id} />;
}
