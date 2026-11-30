import "server-only";
import { Redis } from "@upstash/redis";
import { serverConfig, type ServerConfig } from "../config";
import { RedisSessionStore, type RedisLike } from "../session/redis";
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

/**
 * Memoria con una sola instancia (Docker, ADR-003); Redis (Upstash) si está
 * configurado. En Vercel (varias instancias) Redis es obligatorio: sin él las
 * sesiones se perderían entre peticiones y el refresco se pisaría.
 */
export function sessionStore(
  config: ServerConfig,
  env: Record<string, string | undefined> = process.env,
): SessionStore {
  const url = env.UPSTASH_REDIS_REST_URL ?? env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN ?? env.KV_REST_API_TOKEN;
  const ttl = { idleMs: config.idleTtlMs, absoluteMs: config.absoluteTtlMs };
  if (url && token) {
    if (!url.startsWith("https://")) throw new Error("El Redis de las sesiones debe ir por HTTPS");
    // Sin deserialización automática: lo que se guarda es texto cifrado, no JSON.
    const r = new Redis({ url, token, automaticDeserialization: false });
    const redis: RedisLike = {
      get: (k) => r.get(k),
      set: (k, v, o) => (o.nx ? r.set(k, v, { px: o.px, nx: true }) : r.set(k, v, { px: o.px })),
      del: (...k) => r.del(...k),
      eval: (script, keys, args) => r.eval(script, keys, args),
    };
    return new RedisSessionStore(redis, config.sessionSecret, ttl);
  }
  if (env.VERCEL) throw new Error("En Vercel hace falta Redis (Upstash) para las sesiones");
  return new MemorySessionStore(ttl);
}

export function defaultDeps(): BffDeps {
  if (!g.__kotaroBff) {
    const config = serverConfig();
    g.__kotaroBff = {
      config,
      store: sessionStore(config),
      fetch: globalThis.fetch.bind(globalThis),
      now: Date.now,
    };
  }
  return g.__kotaroBff;
}
