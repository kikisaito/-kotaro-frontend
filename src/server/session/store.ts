import "server-only";

// Sesiones en el servidor (ADR-003). El navegador solo tiene el id, firmado.

export type SessionUser = {
  id: string;
  username: string;
  role: string;
  mfa_enabled: boolean;
  [k: string]: unknown;
};

export type Session = {
  id: string;
  createdAt: number;
  lastSeenAt: number;
  accessToken: string;
  /** Cuándo vence el access token (ms desde la época). */
  accessExpiresAt: number;
  refreshToken: string;
  user: SessionUser;
  /** La sesión se inició con el segundo factor (lo exige /admin/*). */
  mfaSession: boolean;
  /** Token anti-CSRF de esta sesión (cabecera X-Kotaro-CSRF). */
  csrf: string;
};

/**
 * Asíncrono: en un despliegue con una sola instancia (Docker) vive en memoria; en
 * Vercel, donde cada petición puede ir a otra instancia, en Redis (Upstash), con el
 * candado del refresco también compartido (src/server/session/redis.ts).
 */
export interface SessionStore {
  get(id: string): Promise<Session | undefined>;
  set(session: Session): Promise<void>;
  delete(id: string): Promise<void>;
  /** Ejecuta fn en exclusiva para ese id (los refrescos de una sesión nunca se pisan). */
  withLock<T>(id: string, fn: () => Promise<T>): Promise<T>;
}

export type Clock = () => number;

export class MemorySessionStore implements SessionStore {
  private readonly sessions = new Map<string, Session>();
  private readonly locks = new Map<string, Promise<unknown>>();

  constructor(
    private readonly ttl: { idleMs: number; absoluteMs: number },
    private readonly now: Clock = Date.now,
  ) {}

  private expired(s: Session): boolean {
    const t = this.now();
    return t - s.lastSeenAt > this.ttl.idleMs || t - s.createdAt > this.ttl.absoluteMs;
  }

  async get(id: string): Promise<Session | undefined> {
    const s = this.sessions.get(id);
    if (!s) return undefined;
    if (this.expired(s)) {
      this.sessions.delete(id);
      return undefined;
    }
    s.lastSeenAt = this.now();
    return s;
  }

  async set(session: Session): Promise<void> {
    this.sessions.set(session.id, session);
    if (this.sessions.size % 100 === 0) this.sweep();
  }

  async delete(id: string): Promise<void> {
    this.sessions.delete(id);
  }

  size(): number {
    return this.sessions.size;
  }

  /** Borra las vencidas (también se hace al leerlas). */
  sweep(): void {
    for (const [id, s] of this.sessions) if (this.expired(s)) this.sessions.delete(id);
  }

  async withLock<T>(id: string, fn: () => Promise<T>): Promise<T> {
    const previous = this.locks.get(id) ?? Promise.resolve();
    const run = previous.catch(() => undefined).then(fn);
    const tail = run.catch(() => undefined);
    this.locks.set(id, tail);
    try {
      return await run;
    } finally {
      if (this.locks.get(id) === tail) this.locks.delete(id);
    }
  }
}

export function newSessionId(): string {
  // 256 bits; base64url para que vaya tal cual en la cookie.
  return Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url");
}

export function newCsrfToken(): string {
  return Buffer.from(crypto.getRandomValues(new Uint8Array(24))).toString("base64url");
}
