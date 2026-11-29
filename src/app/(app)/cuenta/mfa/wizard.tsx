"use client";

import Link from "@/components/ui/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSession } from "@/components/session";
import { Button, buttonClass } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/code";
import { TextField } from "@/components/ui/field";
import { ErrorState, Notice } from "@/components/ui/states";
import { api } from "@/lib/api/client";
import { QrCode } from "./qr";

// Asistente del MFA (fase 3): pedir el secreto → QR → código → activar → login.
// El secreto y el QR se muestran una sola vez: viven solo en el estado de este
// componente (no en la caché de consultas) y desaparecen al salir.

type Setup = { secret: string; otpauth_uri: string };

export function MfaWizard() {
  const router = useRouter();
  const { user } = useSession();
  const [setup, setSetup] = useState<Setup>();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();

  if (user?.mfa_enabled) {
    return (
      <Notice tone="ok" title="El segundo factor ya está activo">
        <Link href="/cuenta">Volver a mi cuenta</Link>
      </Notice>
    );
  }

  if (!setup) {
    return (
      <div className="flex flex-col gap-4">
        <ol className="flex max-w-prose list-decimal flex-col gap-2 pl-6">
          <li>Instala una app de autenticación (por ejemplo, la de tu gestor de contraseñas).</li>
          <li>Escanea el código QR que verás a continuación. Solo se muestra una vez.</li>
          <li>Escribe el código de 6 dígitos que te dé la app.</li>
          <li>Se cerrarán tus sesiones: volverás a entrar con la contraseña y el código.</li>
        </ol>
        {error ? <ErrorState error={error} compact /> : null}
        <div className="flex gap-2">
          <Button
            variant="primary"
            busy={busy}
            onClick={async () => {
              setBusy(true);
              setError(undefined);
              try {
                const { data } = await api.POST("/mfa/setup");
                if (data) setSetup({ secret: data.secret, otpauth_uri: data.otpauth_uri });
              } catch (e) {
                setError(e);
              } finally {
                setBusy(false);
              }
            }}
          >
            Generar el código QR
          </Button>
          <Link href="/cuenta" className={buttonClass("ghost")}>
            Cancelar
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      method="post"
      className="flex flex-col gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(undefined);
        try {
          await api.POST("/mfa/activate", { body: { code } });
          setSetup(undefined);
          router.replace("/entrar?motivo=mfa");
          router.refresh();
        } catch (err) {
          setCode("");
          setError(err);
        } finally {
          setBusy(false);
        }
      }}
    >
      <Notice tone="warn" title="Solo se muestra una vez">
        Si sales de esta pantalla sin activar, tendrás que generar un código nuevo.
      </Notice>
      <div className="flex flex-wrap items-start gap-6">
        <QrCode value={setup.otpauth_uri} label="Código QR para tu app de autenticación" />
        <div className="flex max-w-sm flex-col gap-2">
          <p>¿No puedes escanearlo? Escribe esta clave en la app:</p>
          <code className="bg-surface-2 rounded px-2 py-1 font-mono text-lg tracking-wider break-all">
            {setup.secret}
          </code>
          <CopyButton value={setup.secret} label="Copiar la clave" />
        </div>
      </div>
      <TextField
        label="Código de la app"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        required
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
      />
      {error ? <ErrorState error={error} compact /> : null}
      <div>
        <Button type="submit" variant="primary" busy={busy} disabled={code.length !== 6}>
          Activar el segundo factor
        </Button>
      </div>
    </form>
  );
}
