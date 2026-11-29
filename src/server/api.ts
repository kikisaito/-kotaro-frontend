import "server-only";
import createClient from "openapi-fetch";
import { cookies, headers } from "next/headers";
import type { paths } from "@/contract/schema.gen";
import { ApiError, problemFromResponse } from "@/lib/api/problem";
import { defaultDeps } from "./bff/deps";
import { handleBff } from "./bff/forward";

// Cliente del contrato para Server Components: arma la misma petición que mandaría
// el navegador (con su cookie y la IP que dio el gateway) y la pasa por el BFF, así
// que hereda la lista blanca, el refresco serializado y el formato de los errores.
// Solo lecturas (GET): las escrituras van desde el navegador, con su token CSRF.

const INTERNAL = "http://bff.internal";

async function bffFetch(input: Request): Promise<Response> {
  if (input.method !== "GET") throw new Error("serverApi solo hace lecturas");
  const deps = defaultDeps();
  const h = await headers();
  const forwarded = new Headers({ accept: input.headers.get("accept") ?? "application/json" });
  const cookie = (await cookies()).toString();
  if (cookie) forwarded.set("cookie", cookie);
  for (const name of ["x-forwarded-for", "x-request-id", "user-agent"]) {
    const v = h.get(name);
    if (v) forwarded.set(name, v);
  }
  const url = new URL(input.url);
  return handleBff(new Request(`${INTERNAL}${url.pathname}${url.search}`, { headers: forwarded }), deps);
}

export const serverApi = createClient<paths>({ baseUrl: `${INTERNAL}/bff`, fetch: bffFetch });

serverApi.use({
  async onResponse({ response }) {
    if (!response.ok) throw await problemFromResponse(response);
    return response;
  },
});

/** Para las páginas: un 404 de la API es «no encontrado» (también lo ajeno). */
export function isNotFound(e: unknown): boolean {
  return e instanceof ApiError && e.status === 404;
}
