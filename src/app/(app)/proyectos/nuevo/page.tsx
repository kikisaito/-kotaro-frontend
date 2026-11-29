import { NewProject } from "./new-project";

export const metadata = { title: "Nuevo proyecto" };

export default function Page() {
  return (
    <main id="contenido" className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-3xl font-extrabold">Nuevo proyecto</h1>
      <NewProject />
    </main>
  );
}
