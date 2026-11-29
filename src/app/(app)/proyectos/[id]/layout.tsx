import { ProjectFrame } from "./project-frame";

export default async function Layout({ children, params }: LayoutProps<"/proyectos/[id]">) {
  const { id } = await params;
  return <ProjectFrame id={id}>{children}</ProjectFrame>;
}
