import type { BffDeps } from "@/server/bff/deps";
import { MemorySessionStore } from "@/server/session/store";
import { FakeApi } from "./fake-api";

export const ORIGIN = "https://localhost:9444";

export function setup(opts: { trustProxy?: boolean; apiClientIpKey?: string } = {}) {
  const api = new FakeApi();
  let clock = 1_000_000;
  const deps: BffDeps = {
    config: {
      apiUrl: new URL("http://platform-api:8000"),
      publicOrigin: ORIGIN,
      sessionSecret: "s".repeat(48),
      trustProxy: opts.trustProxy ?? true,
      apiClientIpKey: opts.apiClientIpKey,
      idleTtlMs: 30 * 60_000,
      absoluteTtlMs: 12 * 3600_000,
    },
    store: new MemorySessionStore({ idleMs: 30 * 60_000, absoluteMs: 12 * 3600_000 }, () => clock),
    fetch: api.fetch as typeof fetch,
    now: () => clock,
  };
  return {
    api,
    deps,
    advance(ms: number) {
      clock += ms;
    },
  };
}

type ReqInit = {
  method?: string;
  body?: string | Uint8Array;
  headers?: Record<string, string>;
  cookie?: string;
  csrf?: string | null;
  origin?: string | null;
};

/** Una petición como la manda el navegador a través del gateway. */
export function req(path: string, init: ReqInit = {}): Request {
  const method = init.method ?? "GET";
  const headers = new Headers({ "x-forwarded-for": "203.0.113.7", "x-request-id": "gateway-req-0001" });
  if (method !== "GET") {
    if (init.origin !== null) headers.set("origin", init.origin ?? ORIGIN);
    if (init.csrf !== null) headers.set("x-kotaro-csrf", init.csrf ?? "anon");
  }
  if (init.body !== undefined && typeof init.body === "string")
    headers.set("content-type", "application/json");
  if (init.cookie) headers.set("cookie", init.cookie);
  for (const [k, v] of Object.entries(init.headers ?? {})) headers.set(k, v);
  return new Request(`${ORIGIN}${path}`, { method, headers, body: init.body as BodyInit | undefined });
}

/** La cookie de sesión de una respuesta, lista para mandarla de vuelta. */
export function cookieFrom(res: Response): string {
  const set = res.headers.get("set-cookie") ?? "";
  return set.split(";")[0] ?? "";
}
