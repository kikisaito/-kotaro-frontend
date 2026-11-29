"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSession } from "@/components/session";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { ErrorState } from "@/components/ui/states";
import { ApiError } from "@/lib/api/problem";

// Entrar en dos pasos si la cuenta tiene MFA. La contraseña se conserva solo en el
// estado de este componente entre los dos pasos, y se borra al terminar, al
// cancelar o a los 2 minutos (fase 3). Nunca en almacenamiento ni en la URL.

const MFA_WINDOW_MS = 2 * 60_000;

export function LoginForm({ returnTo }: { returnTo: string }) {
  const { signIn } = useSession();
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [totp, setTotp] = useState("");
  const [step, setStep] = useState<"password" | "code">("password");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const codeRef = useRef<HTMLInputElement>(null);

  // El paso del código caduca: se olvida la contraseña.
  useEffect(() => {
    if (step !== "code") return;
    codeRef.current?.focus();
    const t = setTimeout(() => {
      setPassword("");
      setTotp("");
      setStep("password");
      setError(new ApiError({ status: 401, code: "session_expired", title: "" }));
    }, MFA_WINDOW_MS);
    return () => clearTimeout(t);
  }, [step]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try {
      const user = await signIn({ username, password, ...(step === "code" ? { totp } : {}) });
      setPassword("");
      setTotp("");
      const terms = user.terms;
      router.replace(
        terms && !terms.accepted ? `/terminos?volver=${encodeURIComponent(returnTo)}` : returnTo,
      );
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError && err.code === "mfa_required") {
        setStep("code");
      } else {
        if (err instanceof ApiError && err.code === "invalid_credentials") setPassword("");
        if (err instanceof ApiError && err.code === "mfa_invalid") setTotp("");
        setError(err);
      }
    } finally {
      setBusy(false);
    }
  }

  if (step === "code") {
    return (
      <form method="post" onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <p>
          La cuenta <strong>{username}</strong> tiene el segundo factor activo. Escribe el código de 6 dígitos
          de tu app de autenticación.
        </p>
        <TextField
          ref={codeRef}
          label="Código"
          name="totp"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          value={totp}
          onChange={(e) => setTotp(e.target.value.replace(/\D/g, "").slice(0, 6))}
        />
        {error ? <ErrorState error={error} compact /> : null}
        <div className="flex gap-2">
          <Button type="submit" variant="primary" busy={busy} disabled={totp.length !== 6}>
            Entrar
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setPassword("");
              setTotp("");
              setError(undefined);
              setStep("password");
            }}
          >
            Cancelar
          </Button>
        </div>
      </form>
    );
  }

  return (
    <form method="post" onSubmit={submit} className="flex flex-col gap-4">
      <TextField
        label="Usuario"
        name="username"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        required
        maxLength={64}
        value={username}
        onChange={(e) => setUsername(e.target.value)}
      />
      <TextField
        label="Contraseña"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        maxLength={128}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {error ? <ErrorState error={error} compact /> : null}
      <Button type="submit" variant="primary" busy={busy} disabled={!username || !password}>
        Entrar
      </Button>
    </form>
  );
}
