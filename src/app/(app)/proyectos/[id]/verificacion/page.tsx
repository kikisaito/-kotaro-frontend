import { VerificationScreen } from "./verification";

export const metadata = { title: "Verificación" };

export default async function Page({ params }: PageProps<"/proyectos/[id]/verificacion">) {
  const { id } = await params;
  return <VerificationScreen id={id} />;
}
