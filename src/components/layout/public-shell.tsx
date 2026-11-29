import type { ReactNode } from "react";
import { Wordmark } from "./wordmark";

/** Pantallas sin sesión (registro, entrar, términos): una columna estrecha, sin navegación. */
export function PublicShell({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto w-full max-w-md px-4 pt-10">
        <Wordmark />
      </header>
      <main id="contenido" className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-10">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-extrabold">{title}</h1>
          {intro ? <div className="text-ink-soft">{intro}</div> : null}
        </div>
        {children}
      </main>
    </div>
  );
}
