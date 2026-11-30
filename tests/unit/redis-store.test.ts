import { describe, expect, it } from "vitest";
import { RedisSessionStore, type RedisLike } from "@/server/session/redis";
import { sessionStore } from "@/server/bff/deps";
import type { Session } from "@/server/session/store";
import type { ServerConfig } from "@/server/config";

/** Redis falso en memoria con TTL y el script de liberación del candado. */
class FakeRedis implements RedisLike {
  data = new Map<string, { v: string; until: number }>();
  constructor(private readonly clock: () => number) {}
  private live(k: string) {
    const e = this.data.get(k);
    if (e && e.until <= this.clock()) this.data.delete(k);
    return this.data.get(k);
  }
  async get<T>(k: string) {
    return (this.live(k)?.v ?? null) as T | null;
  }
  async set(k: string, v: string, o: { px: number; nx?: boolean }) {
    if (o.nx && this.live(k)) return null;
    this.data.set(k, { v, until: this.clock() + o.px });
    return "OK";
  }
  async del(...keys: string[]) {
    let n = 0;
    for (const k of keys) if (this.data.delete(k)) n++;
    return n;
  }
  async eval<A extends unknown[], R>(_s: string, keys: string[], args: A) {
    const e = this.live(keys[0]!);
    if (e && e.v === args[0]) {
      this.data.delete(keys[0]!);
      return 1 as R;
    }
    return 0 as R;
  }
}

const SECRET = "s".repeat(48);
const TTL = { idleMs: 30 * 60_000, absoluteMs: 12 * 3600_000 };

function session(id: string, at: number): Session {
  return {
    id,
    createdAt: at,
    lastSeenAt: at,
    accessToken: "eyJ.access.token",
    accessExpiresAt: at + 900_000,
    refreshToken: "refresh-secreto",
    user: { id: "u1", username: "ana", role: "analyst", mfa_enabled: false },
    mfaSession: false,
    csrf: "csrf",
  };
}

describe("sesiones en Redis", () => {
  it("guarda cifrado: ni los tokens ni el usuario se leen en Redis", async () => {
    const redis = new FakeRedis(() => 0);
    const store = new RedisSessionStore(redis, SECRET, TTL, () => 0);
    await store.set(session("a", 0));
    const raw = [...redis.data.values()].map((e) => e.v).join("");
    expect(raw).toMatch(/^v1\./);
    expect(raw).not.toMatch(/access|refresh-secreto|ana|eyJ/);
    expect((await store.get("a"))?.refreshToken).toBe("refresh-secreto");
  });

  it("con otra clave o alterada, no hay sesión", async () => {
    const redis = new FakeRedis(() => 0);
    await new RedisSessionStore(redis, SECRET, TTL, () => 0).set(session("a", 0));
    expect(await new RedisSessionStore(redis, "x".repeat(48), TTL, () => 0).get("a")).toBeUndefined();
    const e = redis.data.get("kotaro:s:a")!;
    e.v = e.v.slice(0, -4) + (e.v.endsWith("AAAA") ? "BBBB" : "AAAA");
    expect(await new RedisSessionStore(redis, SECRET, TTL, () => 0).get("a")).toBeUndefined();
  });

  it("caduca por inactividad (TTL) y por tiempo absoluto", async () => {
    let now = 0;
    const redis = new FakeRedis(() => now);
    const store = new RedisSessionStore(redis, SECRET, { idleMs: 1000, absoluteMs: 5000 }, () => now);
    await store.set(session("a", 0));
    now = 1500;
    expect(await store.get("a")).toBeUndefined();

    now = 0;
    await store.set(session("b", 0));
    // Lecturas frecuentes no extienden más allá del tiempo absoluto.
    const quick = new RedisSessionStore(redis, SECRET, { idleMs: 1000, absoluteMs: 2500 }, () => now);
    for (now = 500; now <= 3000; now += 500) await quick.set({ ...(await quick.get("b"))!, lastSeenAt: now });
    expect(await quick.get("b")).toBeUndefined();
  });

  it("borrar", async () => {
    const store = new RedisSessionStore(new FakeRedis(() => 0), SECRET, TTL, () => 0);
    await store.set(session("a", 0));
    await store.delete("a");
    expect(await store.get("a")).toBeUndefined();
  });

  it("el candado se comparte entre instancias: nunca dos refrescos a la vez", async () => {
    const redis = new FakeRedis(Date.now);
    const instancias = [0, 1, 2, 3].map(
      () => new RedisSessionStore(redis, SECRET, TTL, Date.now, () => new Promise((r) => setTimeout(r, 2))),
    );
    let dentro = 0;
    let maximo = 0;
    const tarea = async () => {
      dentro++;
      maximo = Math.max(maximo, dentro);
      await new Promise((r) => setTimeout(r, 5));
      dentro--;
    };
    await Promise.all(Array.from({ length: 20 }, (_, i) => instancias[i % 4]!.withLock("sid", tarea)));
    expect(maximo).toBe(1);
    // Ids distintos no se esperan entre sí, y el candado se libera aunque fn falle.
    await expect(
      instancias[0]!.withLock("x", async () => Promise.reject(new Error("falla"))),
    ).rejects.toThrow("falla");
    await expect(instancias[1]!.withLock("x", async () => 42)).resolves.toBe(42);
  });

  it("solo libera el candado quien lo tiene", async () => {
    let now = 0;
    const redis = new FakeRedis(() => now);
    const store = new RedisSessionStore(
      redis,
      SECRET,
      TTL,
      () => now,
      async () => {
        now += 50;
      },
    );
    // El candado vence mientras fn sigue (más de 15 s) y otro lo toma: al terminar, el
    // primero no debe borrar el del segundo.
    await store.withLock("s", async () => {
      now += 16_000;
      await redis.set("kotaro:lock:s", "del-otro", { px: 15_000 });
    });
    expect(await redis.get<string>("kotaro:lock:s")).toBe("del-otro");
  });
});

describe("qué almacén se usa", () => {
  const config = { sessionSecret: SECRET, idleTtlMs: 1, absoluteTtlMs: 2 } as ServerConfig;

  it("memoria sin Redis, fuera de Vercel", () => {
    expect(sessionStore(config, {}).constructor.name).toBe("MemorySessionStore");
  });

  it("Redis si está configurado (Upstash o las variables KV de Vercel)", () => {
    expect(
      sessionStore(config, { UPSTASH_REDIS_REST_URL: "https://x.upstash.io", UPSTASH_REDIS_REST_TOKEN: "t" })
        .constructor.name,
    ).toBe("RedisSessionStore");
    expect(
      sessionStore(config, { KV_REST_API_URL: "https://x.upstash.io", KV_REST_API_TOKEN: "t" }).constructor
        .name,
    ).toBe("RedisSessionStore");
  });

  it("en Vercel sin Redis no arranca; Redis sin HTTPS tampoco", () => {
    expect(() => sessionStore(config, { VERCEL: "1" })).toThrow(/Redis/);
    expect(() =>
      sessionStore(config, { UPSTASH_REDIS_REST_URL: "http://x", UPSTASH_REDIS_REST_TOKEN: "t" }),
    ).toThrow(/HTTPS/);
  });
});
