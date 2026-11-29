import { Account } from "./account";

export const metadata = { title: "Mi cuenta" };

export default function Page() {
  return (
    <main id="contenido" className="flex max-w-3xl flex-col gap-8">
      <h1 className="text-3xl font-extrabold">Mi cuenta</h1>
      <Account />
    </main>
  );
}
