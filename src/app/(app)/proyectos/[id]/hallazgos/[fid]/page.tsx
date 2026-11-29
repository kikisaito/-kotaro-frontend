import { FindingScreen } from "./finding";

export const metadata = { title: "Hallazgo" };

export default async function Page({ params }: PageProps<"/proyectos/[id]/hallazgos/[fid]">) {
  const { id, fid } = await params;
  return <FindingScreen id={id} fid={fid} />;
}
