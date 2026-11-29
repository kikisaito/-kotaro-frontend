import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Mono, Atkinson_Hyperlegible_Next } from "next/font/google";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import { THEME_COOKIE, parseTheme } from "@/lib/theme";
import { currentSession } from "@/server/auth";
import { Providers } from "./providers";
import "./globals.css";

// Atkinson Hyperlegible: diseñada para la legibilidad (accesibilidad primero).
// next/font la descarga en el build y la sirve desde el propio frontend: sin CDNs.
const sans = Atkinson_Hyperlegible_Next({ subsets: ["latin", "latin-ext"], variable: "--font-atkinson" });
const mono = Atkinson_Hyperlegible_Mono({ subsets: ["latin"], variable: "--font-atkinson-mono" });

export const metadata: Metadata = {
  title: { default: "Kotaro", template: "%s · Kotaro" },
  description: "Auditoría y hardening de APIs",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Todas las páginas se renderizan por petición: una página estática no tendría
  // el nonce de la CSP y sus scripts quedarían bloqueados (ADR-005).
  await connection();
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);
  const session = await currentSession();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html
      lang="es"
      data-theme={theme === "system" ? undefined : theme}
      className={`${sans.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <a
          href="#contenido"
          className="bg-stamp text-stamp-ink sr-only rounded-[var(--radius-control)] px-3 py-2 focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
        >
          Ir al contenido
        </a>
        <Providers user={session?.user} mfaSession={session?.mfaSession} nonce={nonce}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
