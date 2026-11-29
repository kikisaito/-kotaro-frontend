"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Endpoint } from "@/components/ui/code";
import { Dialog } from "@/components/ui/dialog";
import { Select, TextField } from "@/components/ui/field";
import { ErrorState, Notice } from "@/components/ui/states";
import { errorMessage } from "@/i18n/errors";
import { api, ApiError } from "@/lib/api/client";
import type { Identity, Operation } from "@/lib/api/types";
import {
  credentialBody,
  draftTouched,
  EMPTY_DRAFT,
  validateIdentity,
  type AuthType,
  type CredentialDraft,
  type Role,
} from "./credential";

// Alta y edición de una identidad. La credencial nunca vuelve de la API: al editar,
// los campos secretos empiezan vacíos y, si se dejan así, no se toca la guardada.
// El borrador se descarta al cerrar el diálogo (el componente se desmonta).

const TYPES: { value: AuthType; label: string; help: string }[] = [
  {
    value: "login",
    label: "Login automático",
    help: "Kotaro entra con usuario y contraseña de prueba y usa el token o la cookie que devuelva.",
  },
  { value: "bearer", label: "Token (Bearer)", help: "Un token fijo en Authorization: Bearer." },
  { value: "cookie", label: "Cookie", help: "Una cookie de sesión fija." },
  { value: "header", label: "Cabecera", help: "Una cabecera propia (por ejemplo X-API-Key)." },
];

export function IdentityForm({
  projectId,
  identity,
  operations,
  onClose,
}: {
  projectId: string;
  identity?: Identity;
  operations: Operation[];
  onClose: (changed: boolean) => void;
}) {
  const creating = !identity;
  const [name, setName] = useState(identity?.name ?? "");
  const [role, setRole] = useState<Role>((identity?.role as Role) ?? "user");
  const [roleLabel, setRoleLabel] = useState(identity?.role_label ?? "");
  const [type, setType] = useState<AuthType>((identity?.auth_type as AuthType) ?? "login");
  const [fieldName, setFieldName] = useState(identity?.field_name ?? "");
  const [loginOp, setLoginOp] = useState(identity?.login_operation_id ?? "");
  const [draft, setDraft] = useState<CredentialDraft>(EMPTY_DRAFT);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);

  const loginOps = operations.filter((o) => !o.retired && (o.method === "POST" || o.method === "PUT"));
  const set = (k: keyof CredentialDraft) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setDraft((d) => ({ ...d, [k]: e.target.value }));
  const secretHint = creating
    ? undefined
    : "Déjalo vacío para conservar el guardado; si escribes, lo reemplaza entero.";

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const local = validateIdentity({ type, draft, fieldName, loginOperation: loginOp, creating });
    if (!name.trim()) local.name = "Ponle un nombre.";
    setErrors(local);
    if (Object.keys(local).length) return;
    setBusy(true);
    setError(undefined);
    const common = {
      name: name.trim(),
      role,
      role_label: role === "other" ? roleLabel.trim() || null : null,
      field_name: type === "cookie" || type === "header" ? fieldName : null,
      login_operation_id: type === "login" ? loginOp : null,
    };
    try {
      if (creating) {
        await api.POST("/projects/{project_id}/identities", {
          params: { path: { project_id: projectId } },
          body: { ...common, auth_type: type, credential: credentialBody(type, draft) },
        });
      } else {
        await api.PATCH("/projects/{project_id}/identities/{identity_id}", {
          params: { path: { project_id: projectId, identity_id: identity.id } },
          body: {
            ...common,
            ...(draftTouched(type, draft) ? { credential: credentialBody(type, draft) } : {}),
          },
        });
      }
      setDraft(EMPTY_DRAFT);
      onClose(true);
    } catch (err) {
      if (err instanceof ApiError && err.code === "identity_name_taken")
        setErrors({ name: errorMessage(err.code) });
      else if (err instanceof ApiError && err.code === "invalid_login_operation") {
        setErrors({ login_operation_id: errorMessage(err.code) });
      } else setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) {
          setDraft(EMPTY_DRAFT);
          onClose(false);
        }
      }}
      title={creating ? "Nueva identidad" : `Editar ${identity.name}`}
      description="Una cuenta de prueba de tu API con la que Kotaro hará las peticiones."
    >
      <form method="post" onSubmit={save} className="flex flex-col gap-4" noValidate autoComplete="off">
        <TextField
          label="Nombre"
          required
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
        />
        <Select label="Rol en tu API" value={role} onChange={(e) => setRole(e.target.value as Role)}>
          <option value="user">Usuario</option>
          <option value="admin">Administración</option>
          <option value="other">Otro</option>
        </Select>
        {role === "other" ? (
          <TextField
            label="Nombre del rol"
            maxLength={60}
            value={roleLabel}
            onChange={(e) => setRoleLabel(e.target.value)}
          />
        ) : null}
        {creating ? (
          <Select
            label="Cómo se autentica"
            value={type}
            onChange={(e) => setType(e.target.value as AuthType)}
            hint={TYPES.find((t) => t.value === type)?.help}
          >
            {TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
        ) : (
          <p>
            Tipo: <strong>{TYPES.find((t) => t.value === type)?.label ?? type}</strong>{" "}
            {identity.credential_suffix ? (
              <span className="text-ink-soft">(credencial ••••{identity.credential_suffix})</span>
            ) : null}
          </p>
        )}

        {type === "bearer" ? (
          <TextField
            label="Token"
            type="password"
            autoComplete="new-password"
            spellCheck={false}
            hint={secretHint}
            value={draft.token}
            onChange={set("token")}
            error={errors.token}
          />
        ) : null}
        {type === "cookie" || type === "header" ? (
          <>
            <TextField
              label={type === "cookie" ? "Nombre de la cookie" : "Nombre de la cabecera"}
              required
              spellCheck={false}
              className="font-mono"
              placeholder={type === "cookie" ? "session" : "X-API-Key"}
              value={fieldName}
              onChange={(e) => setFieldName(e.target.value)}
              error={errors.field_name}
            />
            <TextField
              label="Valor"
              type="password"
              autoComplete="new-password"
              spellCheck={false}
              hint={secretHint}
              value={draft.value}
              onChange={set("value")}
              error={errors.value}
            />
          </>
        ) : null}
        {type === "login" ? (
          <>
            <Select
              label="Operación de login"
              required
              value={loginOp}
              onChange={(e) => setLoginOp(e.target.value)}
              error={errors.login_operation_id}
              hint={
                loginOps.length === 0
                  ? "No hay POST ni PUT en el contrato: importa el contrato primero."
                  : undefined
              }
            >
              <option value="">Elige una…</option>
              {loginOps.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.method} {o.path}
                </option>
              ))}
            </Select>
            {loginOp ? (
              <p className="text-sm">
                Kotaro llamará a{" "}
                <Endpoint
                  method={loginOps.find((o) => o.id === loginOp)?.method ?? ""}
                  path={loginOps.find((o) => o.id === loginOp)?.path ?? ""}
                />{" "}
                y usará el token de la respuesta o, si no hay, su cookie.
              </p>
            ) : null}
            <TextField
              label="Usuario de prueba"
              autoComplete="off"
              spellCheck={false}
              hint={secretHint}
              value={draft.username}
              onChange={set("username")}
              error={errors.username}
            />
            <TextField
              label="Contraseña de prueba"
              type="password"
              autoComplete="new-password"
              value={draft.password}
              onChange={set("password")}
            />
            <details className="border-line rounded-[var(--radius-control)] border p-3">
              <summary className="cursor-pointer font-semibold">Campos del login (avanzado)</summary>
              <div className="mt-3 flex flex-col gap-3">
                <TextField
                  label="Campo del usuario"
                  placeholder="username"
                  className="font-mono"
                  value={draft.username_field}
                  onChange={set("username_field")}
                  error={errors.username_field}
                />
                <TextField
                  label="Campo de la contraseña"
                  placeholder="password"
                  className="font-mono"
                  value={draft.password_field}
                  onChange={set("password_field")}
                  error={errors.password_field}
                />
                <TextField
                  label="Dónde está el token en la respuesta"
                  placeholder="data.token"
                  hint="Si no se indica, se busca access_token, auth_token, token…"
                  className="font-mono"
                  value={draft.token_field}
                  onChange={set("token_field")}
                  error={errors.token_field}
                />
              </div>
            </details>
          </>
        ) : null}
        <Notice>
          Usa cuentas de prueba, nunca las de personas reales. La credencial se guarda cifrada y no vuelve a
          mostrarse.
        </Notice>
        {error ? <ErrorState error={error} compact /> : null}
        <div className="flex justify-end">
          <Button type="submit" variant="primary" busy={busy}>
            {creating ? "Crear identidad" : "Guardar cambios"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
