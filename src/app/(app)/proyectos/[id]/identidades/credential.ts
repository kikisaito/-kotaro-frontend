// Credenciales de las identidades (fase 6). Funciones puras, probadas.

export type AuthType = "login" | "bearer" | "cookie" | "header";
export type Role = "admin" | "user" | "other";

/** Copia de FORBIDDEN_HEADERS del backend (engine/auth.py): la API lo vuelve a comprobar. */
export const FORBIDDEN_HEADERS = new Set([
  "host",
  "content-length",
  "content-type",
  "transfer-encoding",
  "connection",
  "cookie",
  "upgrade",
  "te",
  "trailer",
  "proxy-authorization",
  "x-forwarded-for",
  "x-forwarded-host",
  "x-real-ip",
  "forwarded",
]);

export const TOKEN_CHARS = /^[A-Za-z0-9!#$%&'*+.^_`|~-]{1,100}$/;
export const FIELD_PATH = /^[A-Za-z0-9_.-]{1,100}$/;

export type CredentialDraft = {
  token: string;
  value: string;
  username: string;
  password: string;
  username_field: string;
  password_field: string;
  token_field: string;
};

export const EMPTY_DRAFT: CredentialDraft = {
  token: "",
  value: "",
  username: "",
  password: "",
  username_field: "",
  password_field: "",
  token_field: "",
};

/** ¿Escribió algo secreto? En una edición, nada escrito = no tocar la credencial guardada. */
export function draftTouched(type: AuthType, d: CredentialDraft): boolean {
  if (type === "bearer") return d.token !== "";
  if (type === "login") return d.username !== "" || d.password !== "";
  return d.value !== "";
}

/** Solo los campos del tipo (la API rechaza los demás con 422). */
export function credentialBody(type: AuthType, d: CredentialDraft): Record<string, string> {
  if (type === "bearer") return { token: d.token };
  if (type === "cookie" || type === "header") return { value: d.value };
  const out: Record<string, string> = { username: d.username, password: d.password };
  for (const k of ["username_field", "password_field", "token_field"] as const) {
    if (d[k].trim()) out[k] = d[k].trim();
  }
  return out;
}

/** Errores locales antes de enviar (la API decide igual). Devuelve campo → mensaje. */
export function validateIdentity(input: {
  type: AuthType;
  draft: CredentialDraft;
  fieldName: string;
  loginOperation: string;
  creating: boolean;
}): Record<string, string> {
  const e: Record<string, string> = {};
  const { type, draft: d, fieldName, creating } = input;
  const needSecret = creating || draftTouched(type, d);
  if (type === "bearer" && needSecret && !d.token) e.token = "Escribe el token.";
  if ((type === "cookie" || type === "header") && needSecret && !d.value) e.value = "Escribe el valor.";
  if (/[\r\n]/.test(d.token + d.value + d.username + d.password)) e.value = "Sin saltos de línea.";
  if (type === "cookie" || type === "header") {
    if (!TOKEN_CHARS.test(fieldName)) e.field_name = "Un nombre válido de cabecera o cookie.";
    else if (type === "header" && FORBIDDEN_HEADERS.has(fieldName.toLowerCase())) {
      e.field_name = "Esa cabecera la pone el propio motor: elige otra.";
    }
  }
  if (type === "login") {
    if (needSecret && (!d.username || !d.password))
      e.username = "Escribe el usuario y la contraseña de prueba.";
    if (!input.loginOperation) e.login_operation_id = "Elige la operación de login del contrato.";
    for (const k of ["username_field", "password_field", "token_field"] as const) {
      if (d[k] && !FIELD_PATH.test(d[k])) e[k] = "Letras, números, _ . o -.";
    }
  }
  return e;
}
