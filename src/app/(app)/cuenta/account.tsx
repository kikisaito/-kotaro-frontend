"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "@/components/ui/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { useSession } from "@/components/session";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { ConfirmDanger } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/field";
import { ErrorState, Notice } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { api, ApiError } from "@/lib/api/client";
import { applyFieldErrors } from "@/lib/forms";
import { errorMessage } from "@/i18n/errors";
import { formatDate } from "@/lib/format";
import { PasswordMeter } from "../../(publico)/registro/password-meter";

function Panel({ title, children, id }: { title: string; children: ReactNode; id: string }) {
  return (
    <section
      aria-labelledby={id}
      className="border-line bg-surface flex flex-col gap-4 rounded-[var(--radius-panel)] border p-5"
    >
      <h2 id={id} className="text-xl font-bold">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function Account() {
  const { user } = useSession();
  if (!user) return null;
  return (
    <>
      <Panel title="Perfil" id="perfil">
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
          <dt className="text-ink-soft">Usuario</dt>
          <dd className="font-semibold">{user.username}</dd>
          <dt className="text-ink-soft">Rol</dt>
          <dd>{user.role === "admin" ? "Administración" : "Analista"}</dd>
          <dt className="text-ink-soft">Miembro desde</dt>
          <dd>{formatDate(user.created_at)}</dd>
        </dl>
        <EmailForm current={user.email ?? ""} />
      </Panel>
      <Panel title="Contraseña" id="password">
        <PasswordForm />
      </Panel>
      <Panel title="Segundo factor (MFA)" id="mfa">
        <MfaSection enabled={user.mfa_enabled} isAdmin={user.role === "admin"} />
      </Panel>
      <Panel title="Darse de baja" id="baja">
        <DeleteAccount username={user.username} />
      </Panel>
    </>
  );
}

const emailSchema = z.object({ email: z.email("Escribe un email válido.").max(254) });

function EmailForm({ current }: { current: string }) {
  const toast = useToast();
  const { reload } = useSession();
  const [error, setError] = useState<unknown>();
  const f = useForm<z.infer<typeof emailSchema>>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: current },
  });
  const onSubmit = f.handleSubmit(async ({ email }) => {
    setError(undefined);
    try {
      await api.PATCH("/me", { body: { email } });
      await reload();
      toast({ title: "Email guardado", tone: "ok" });
    } catch (e) {
      if (e instanceof ApiError && e.code === "email_unavailable") {
        f.setError("email", { message: errorMessage(e.code) });
      } else if (!applyFieldErrors(e, f.setError, ["email"])) setError(e);
    }
  });
  return (
    <form method="post" onSubmit={onSubmit} className="flex flex-col gap-3" noValidate>
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        error={f.formState.errors.email?.message}
        {...f.register("email")}
      />
      {error ? <ErrorState error={error} compact /> : null}
      <div>
        <Button type="submit" busy={f.formState.isSubmitting}>
          Guardar email
        </Button>
      </div>
    </form>
  );
}

const pwSchema = z
  .object({
    current_password: z.string().min(1, "Escribe tu contraseña actual."),
    password: z.string().min(12, "Al menos 12 caracteres.").max(128),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Las contraseñas no coinciden." })
  .refine((v) => v.password !== v.current_password, {
    path: ["password"],
    message: "Debe ser distinta de la actual.",
  });

function PasswordForm() {
  const router = useRouter();
  const [error, setError] = useState<unknown>();
  const f = useForm<z.infer<typeof pwSchema>>({ resolver: zodResolver(pwSchema), mode: "onBlur" });
  const password = useWatch({ control: f.control, name: "password" });
  const onSubmit = f.handleSubmit(async (v) => {
    setError(undefined);
    try {
      await api.PUT("/me/password", { body: { current_password: v.current_password, password: v.password } });
      // La API cerró todas las sesiones (también esta): a entrar con la nueva.
      router.replace("/entrar?motivo=password");
      router.refresh();
    } catch (e) {
      if (e instanceof ApiError && e.code === "wrong_password") {
        f.setError("current_password", { message: errorMessage(e.code) });
        f.resetField("current_password", { keepError: true });
      } else if (!applyFieldErrors(e, f.setError, ["current_password", "password"])) setError(e);
    }
  });
  return (
    <form method="post" onSubmit={onSubmit} className="flex flex-col gap-3" noValidate>
      <Notice>Al cambiarla se cierran todas tus sesiones, también esta.</Notice>
      <TextField
        label="Contraseña actual"
        type="password"
        autoComplete="current-password"
        error={f.formState.errors.current_password?.message}
        {...f.register("current_password")}
      />
      <TextField
        label="Contraseña nueva"
        type="password"
        autoComplete="new-password"
        hint="Entre 12 y 128 caracteres."
        error={f.formState.errors.password?.message}
        {...f.register("password")}
      />
      <PasswordMeter value={password ?? ""} />
      <TextField
        label="Repite la contraseña nueva"
        type="password"
        autoComplete="new-password"
        error={f.formState.errors.confirm?.message}
        {...f.register("confirm")}
      />
      {error ? <ErrorState error={error} compact /> : null}
      <div>
        <Button type="submit" busy={f.formState.isSubmitting}>
          Cambiar contraseña
        </Button>
      </div>
    </form>
  );
}

function MfaSection({ enabled, isAdmin }: { enabled: boolean; isAdmin: boolean }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();

  if (!enabled) {
    return (
      <div className="flex flex-col gap-3">
        <p>
          <Badge tone="warn">Inactivo</Badge> Con el segundo factor, entrar pide además un código de tu app de
          autenticación.{isAdmin ? " Las cuentas de administración deben tenerlo activo." : ""}
        </p>
        <div>
          <Link href="/cuenta/mfa" className={buttonClass("primary")}>
            Activar el segundo factor
          </Link>
        </div>
      </div>
    );
  }
  if (isAdmin) {
    return (
      <p>
        <Badge tone="stamp">Activo</Badge> Las cuentas de administración deben mantenerlo activo.
      </p>
    );
  }
  return (
    <form
      method="post"
      className="flex flex-col gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(undefined);
        try {
          await api.POST("/mfa/disable", { body: { code, current_password: password } });
          router.replace("/entrar?motivo=seguridad");
          router.refresh();
        } catch (err) {
          setError(err);
          setCode("");
        } finally {
          setBusy(false);
        }
      }}
    >
      <p>
        <Badge tone="stamp">Activo</Badge> Para quitarlo, confirma con tu contraseña y un código. Se cerrarán
        tus sesiones.
      </p>
      <TextField
        label="Contraseña actual"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <TextField
        label="Código"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
      />
      {error ? <ErrorState error={error} compact /> : null}
      <div>
        <Button type="submit" variant="danger" busy={busy} disabled={code.length !== 6 || !password}>
          Quitar el segundo factor
        </Button>
      </div>
    </form>
  );
}

function DeleteAccount({ username }: { username: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  return (
    <div className="flex flex-col gap-3">
      <p className="max-w-prose">
        Borra tu cuenta y <strong>todos tus proyectos</strong>: contratos, identidades, ejecuciones y
        hallazgos. No se puede deshacer.
      </p>
      <TextField
        label="Contraseña actual"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <ConfirmDanger
        title="Borrar la cuenta"
        description="Se borran la cuenta y todos sus proyectos. No se puede deshacer."
        confirmText={username}
        actionLabel="Borrar la cuenta"
        busy={busy}
        error={error}
        trigger={
          <Button variant="danger" disabled={!password} className="self-start">
            Borrar la cuenta…
          </Button>
        }
        onConfirm={async (typed) => {
          setBusy(true);
          setError(undefined);
          try {
            await api.DELETE("/me", { body: { current_password: password, confirm_username: typed } });
            router.replace("/adios");
            router.refresh();
          } catch (e) {
            setError(e instanceof ApiError ? errorMessage(e.code, e.status) : errorMessage("network_error"));
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}
