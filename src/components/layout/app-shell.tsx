import { cookies } from "next/headers";
import Link from "@/components/ui/link";
import type { ReactNode } from "react";
import { parseTheme, THEME_COOKIE } from "@/lib/theme";
import { AccountMenu } from "./account-menu";
import { NavLink } from "./nav-link";
import { ThemeToggle } from "./theme-toggle";
import { Wordmark } from "./wordmark";

/** Pantallas con sesión: barra superior fina y el contenido alineado a la izquierda. */
export async function AppShell({ children, isAdmin }: { children: ReactNode; isAdmin: boolean }) {
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-line bg-surface border-b">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5">
          <Wordmark href="/proyectos" />
          <nav aria-label="Principal" className="flex flex-1 gap-1">
            <NavLink href="/proyectos">Proyectos</NavLink>
            {isAdmin ? <NavLink href="/admin">Administración</NavLink> : null}
          </nav>
          <div className="flex items-center gap-4">
            <ThemeToggle initial={theme} />
            <AccountMenu />
          </div>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-8">{children}</div>
      <footer className="border-line text-ink-soft border-t py-4 text-center text-sm">
        Kotaro audita solo APIs cuya propiedad verificaste. <Link href="/terminos">Términos de uso</Link>
      </footer>
    </div>
  );
}
