import "server-only";
import { serverConfig, type ServerConfig } from "../config";
import { MemorySessionStore, type Clock, type SessionStore } from "../session/store";

// Dependencias del BFF, inyectables para las pruebas (ADR-006).
export type BffDeps = {
  config: ServerConfig;
  store: SessionStore;
  fetch: typeof fetch;
  now: Clock;
};

// Una sola instancia por proceso; en `next dev` sobrevive a la recarga en caliente.
const g = globalThis as unknown as { __kotaroBff?: BffDeps };

export function defaultDeps(): BffDeps {
  if (!g.__kotaroBff) {
    const config = serverConfig();
    g.__kotaroBff = {
      config,
      store: new MemorySessionStore({ idleMs: config.idleTtlMs, absoluteMs: config.absoluteTtlMs }),
      fetch: globalThis.fetch.bind(globalThis),
      now: Date.now,
    };
  }
  return g.__kotaroBff;
}
