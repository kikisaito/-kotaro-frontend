import "server-only";
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import type { Clock, Session, SessionStore } from "./store";

// Sesiones en Redis (Upstash) para despliegues con varias instancias (Vercel), donde
// la memoria del proceso no sirve: cada petición puede ir a otra instancia.
//
// - Cada sesión se guarda cifrada (AES-256-GCM, clave derivada de SESSION_SECRET):
//   quien lea Redis no obtiene los tokens de la API.
// - Caduca sola por inactividad (TTL de Redis) y por tiempo absoluto (createdAt).
// - El candado del refresco (ADR-003) también va en Redis: SET NX PX con un token
//   propio y liberación atómica (solo lo borra quien lo tiene). Un refresh token de
//   la API es de un solo uso: dos instancias refrescando a la vez cortarían la sesión.

/** Lo mínimo del cliente de Redis que se usa (el de Upstash lo cumple; las pruebas usan uno falso). */
export interface RedisLike {
  get<T = unknown>(key: string): Promise<T | null>;
  set(key: string, value: string, opts: { px: number; nx?: boolean }): Promise<unknown>;
  del(...keys: string[]): Promise<number>;
  eval<A extends unknown[], R>(script: string, keys: string[], args: A): Promise<R>;
}

const PREFIX = "kotaro:s:";
const LOCK_PREFIX = "kotaro:lock:";
const LOCK_TTL_MS = 15_000;
const LOCK_WAIT_MS = 20_000;
/** No se reescribe la sesión en cada lectura: solo si lleva más de esto sin tocarse. */
const TOUCH_EVERY_MS = 60_000;
const RELEASE =
  "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end";

export class RedisSessionStore implements SessionStore {
  private readonly key: Buffer;

  constructor(
    private readonly redis: RedisLike,
    secret: string,
    private readonly ttl: { idleMs: number; absoluteMs: number },
    private readonly now: Clock = Date.now,
    private readonly sleep: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
  ) {
    this.key = Buffer.from(hkdfSync("sha256", secret, "kotaro", "session-store-v1", 32));
  }

  private seal(s: Session): string {
    const iv = randomBytes(12);
    const c = createCipheriv("aes-256-gcm", this.key, iv);
    const body = Buffer.concat([c.update(JSON.stringify(s), "utf8"), c.final()]);
    return `v1.${Buffer.concat([iv, c.getAuthTag(), body]).toString("base64url")}`;
  }

  private open(raw: unknown): Session | undefined {
    if (typeof raw !== "string" || !raw.startsWith("v1.")) return undefined;
    try {
      const buf = Buffer.from(raw.slice(3), "base64url");
      const d = createDecipheriv("aes-256-gcm", this.key, buf.subarray(0, 12));
      d.setAuthTag(buf.subarray(12, 28));
      const json = Buffer.concat([d.update(buf.subarray(28)), d.final()]).toString("utf8");
      return JSON.parse(json) as Session;
    } catch {
      return undefined; // alterada o de otra clave: como si no existiera
    }
  }

  private remainingMs(s: Session): number {
    const t = this.now();
    return Math.min(this.ttl.idleMs, s.createdAt + this.ttl.absoluteMs - t);
  }

  async get(id: string): Promise<Session | undefined> {
    const s = this.open(await this.redis.get<string>(PREFIX + id));
    if (!s) return undefined;
    const t = this.now();
    if (t - s.lastSeenAt > this.ttl.idleMs || t - s.createdAt > this.ttl.absoluteMs) {
      await this.redis.del(PREFIX + id);
      return undefined;
    }
    if (t - s.lastSeenAt > TOUCH_EVERY_MS) {
      s.lastSeenAt = t;
      await this.set(s);
    }
    return s;
  }

  async set(s: Session): Promise<void> {
    const px = this.remainingMs(s);
    if (px <= 0) {
      await this.redis.del(PREFIX + s.id);
      return;
    }
    await this.redis.set(PREFIX + s.id, this.seal(s), { px: Math.ceil(px) });
  }

  async delete(id: string): Promise<void> {
    await this.redis.del(PREFIX + id);
  }

  async withLock<T>(id: string, fn: () => Promise<T>): Promise<T> {
    const lock = LOCK_PREFIX + id;
    const token = randomBytes(16).toString("base64url");
    const deadline = this.now() + LOCK_WAIT_MS;
    for (;;) {
      const ok = await this.redis.set(lock, token, { nx: true, px: LOCK_TTL_MS });
      if (ok === "OK") break;
      if (this.now() > deadline) throw new Error("No se pudo obtener el candado de la sesión");
      await this.sleep(40 + Math.floor(Math.random() * 40));
    }
    try {
      return await fn();
    } finally {
      await this.redis.eval(RELEASE, [lock], [token]).catch(() => undefined);
    }
  }
}
