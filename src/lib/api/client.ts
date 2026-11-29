import createClient, { type Middleware } from "openapi-fetch";
import type { paths } from "@/contract/schema.gen";
import { ApiError, networkError, problemFromResponse } from "./problem";

// Cliente del navegador, tipado por el contrato. Habla solo con el BFF (/bff/*):
// la cookie de sesión va sola, y cada petición que cambia algo lleva el token CSRF.

export const CSRF_HEADER = "X-Kotaro-CSRF";
export const SESSION_ENDED_EVENT = "kotaro:session-ended";

let csrfToken: string | undefined;

/** Lo entrega GET /bff/session; vive solo en memoria (nunca en almacenamiento del navegador). */
export function setCsrfToken(token: string | undefined): void {
  csrfToken = token;
}

/** Valor de la cabecera CSRF: el de la sesión, o uno cualquiera si aún no hay sesión. */
export function csrfHeaderValue(): string {
  return csrfToken ?? "anon";
}

function notifySessionEnded(): void {
  csrfToken = undefined;
  if (typeof window !== "undefined") window.dispatchEvent(new Event(SESSION_ENDED_EVENT));
}

const middleware: Middleware = {
  onRequest({ request }) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      request.headers.set(CSRF_HEADER, csrfHeaderValue());
    }
    return request;
  },
  async onResponse({ response }) {
    if (response.headers.get("x-kotaro-session") === "ended") notifySessionEnded();
    if (!response.ok) {
      const err = await problemFromResponse(response);
      if (err.code === "session_expired") notifySessionEnded();
      throw err;
    }
    return response;
  },
  onError({ error }) {
    if (error instanceof ApiError) return error;
    return networkError();
  },
};

export const api = createClient<paths>({ baseUrl: "/bff", credentials: "same-origin" });
api.use(middleware);

/**
 * Para lo que no es JSON (subir un contrato YAML tal cual, descargar un binario):
 * la misma CSRF y los mismos errores que `api`, sobre fetch.
 */
export async function bffFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);
  if (method !== "GET" && method !== "HEAD") headers.set(CSRF_HEADER, csrfHeaderValue());
  let res: Response;
  try {
    res = await fetch(`/bff${path}`, { ...init, method, headers, credentials: "same-origin" });
  } catch {
    throw networkError();
  }
  if (res.headers.get("x-kotaro-session") === "ended") notifySessionEnded();
  if (!res.ok) {
    const err = await problemFromResponse(res);
    if (err.code === "session_expired") notifySessionEnded();
    throw err;
  }
  return res;
}

export { ApiError };
