import { ProtectionScreen } from "./protection";

export const metadata = { title: "Paquete de protección" };

export default async function Page({ params }: PageProps<"/proyectos/[id]/proteccion">) {
  const { id } = await params;
  return <ProtectionScreen id={id} />;
}
