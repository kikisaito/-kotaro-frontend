import type { Metadata } from "next";
import { connection } from "next/server";
import "./globals.css";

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
  return (
    <html lang="es" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
