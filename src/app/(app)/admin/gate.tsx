"use client";

import Link from "@/components/ui/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useSession } from "@/components/session";
import { Button, buttonClass } from "@/components/ui/button";
import { Notice } from "@/components/ui/states";

// La API exige a la administración el MFA activo y una sesión iniciada con el código
// (si no, 403 mfa_required). Antes de llegar a ese 403, se explica qué hacer.
export function AdminGate({
  mfaEnabled,
  mfaSession,
  children,
}: {
  mfaEnabled: boolean;
  mfaSession: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const { signOut } = useSession();
  if (!mfaEnabled) {
    return (
      <main id="contenido" className="flex max-w-2xl flex-col gap-4">
        <h1 className="text-3xl font-extrabold">Administración</h1>
        <Notice tone="warn" title="Activa el segundo factor para administrar">
          <p className="mb-3">La administración exige el segundo factor (MFA) activo en tu cuenta.</p>
          <Link href="/cuenta/mfa" className={buttonClass("primary", "sm")}>
            Activar el segundo factor
          </Link>
        </Notice>
      </main>
    );
  }
  if (!mfaSession) {
    return (
      <main id="contenido" className="flex max-w-2xl flex-col gap-4">
        <h1 className="text-3xl font-extrabold">Administración</h1>
        <Notice tone="warn" title="Vuelve a entrar con tu código">
          <p className="mb-3">
            Esta sesión no se inició con el segundo factor. Sal y vuelve a entrar con el código de tu app.
          </p>
          <Button
            variant="primary"
            size="sm"
            onClick={async () => {
              await signOut();
              router.replace("/entrar?volver=/admin");
            }}
          >
            Salir y volver a entrar
          </Button>
        </Notice>
      </main>
    );
  }
  return <>{children}</>;
}
