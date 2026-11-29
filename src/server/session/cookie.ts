import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// Cookie de sesión (ADR-003): solo el id, firmado con HMAC-SHA256.
// El prefijo __Host- obliga a Secure, Path=/ y sin Domain: no la puede pisar un subdominio.

export const SESSION_COOKIE = "__Host-kotaro_sid";

function mac(id: string, secret: string): string {
  return createHmac("sha256", secret).update(id).digest("base64url");
}

export function signSessionId(id: string, secret: string): string {
  return `${id}.${mac(id, secret)}`;
}

/** Devuelve el id si la firma es válida; si no, undefined (sin decir por qué). */
export function verifySessionCookie(value: string | undefined, secret: string): string | undefined {
  if (!value || value.length > 200) return undefined;
  const dot = value.lastIndexOf(".");
  if (dot <= 0) return undefined;
  const id = value.slice(0, dot);
  const given = Buffer.from(value.slice(dot + 1));
  const expected = Buffer.from(mac(id, secret));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return undefined;
  return id;
}

export function readCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq > 0 && part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return undefined;
}

export function sessionCookieHeader(value: string, maxAgeSeconds: number): string {
  return `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAgeSeconds}`;
}

export function clearSessionCookieHeader(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}
