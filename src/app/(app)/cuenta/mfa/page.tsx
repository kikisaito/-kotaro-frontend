import { MfaWizard } from "./wizard";

export const metadata = { title: "Activar el segundo factor" };

export default function Page() {
  return (
    <main id="contenido" className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-3xl font-extrabold">Activar el segundo factor</h1>
      <MfaWizard />
    </main>
  );
}
