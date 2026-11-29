// API falsa para las pruebas del BFF: imita las reglas de la API real que importan
// aquí (refresh de un solo uso con contención del reuso, cortes de sesión, límite de
// login por IP) y registra cada petición que recibe.

export type Received = {
  method: string;
  path: string;
  headers: Record<string, string>;
  body: string;
};

type Account = { id: string; username: string; password: string; role: string; mfa: boolean; totp?: string };

export class FakeApi {
  readonly received: Received[] = [];
  refreshCalls = 0;
  /** Segundos de vida del access token que emite. */
  accessTtl = 900;
  private seq = 0;
  private readonly access = new Map<string, string>(); // token → user id
  private readonly refresh = new Map<string, { user: string; used: boolean }>();
  private readonly failuresByIp = new Map<string, number>();
  readonly accounts: Account[] = [
    { id: "u-ana", username: "ana", password: "correcta-larga-1", role: "analyst", mfa: false },
    {
      id: "u-root",
      username: "root",
      password: "correcta-larga-2",
      role: "admin",
      mfa: true,
      totp: "123456",
    },
  ];
  /** Si se pone, la API responde así a la siguiente petición autenticada (y se borra). */
  nextAuthResponse: Response | undefined;
  /** Retraso artificial de /auth/refresh (para provocar carreras). */
  refreshDelayMs = 20;

  readonly fetch = async (input: URL | RequestInfo, init?: RequestInit): Promise<Response> => {
    const url = new URL(String(input));
    const headers: Record<string, string> = {};
    new Headers(init?.headers).forEach((v, k) => (headers[k] = v));
    const body = init?.body ? new TextDecoder().decode(init.body as Uint8Array) : "";
    const method = (init?.method ?? "GET").toUpperCase();
    this.received.push({ method, path: url.pathname + url.search, headers, body });
    return this.route(method, url, headers, body);
  };

  private json(status: number, body: unknown, extra: Record<string, string> = {}): Response {
    const type = status >= 400 ? "application/problem+json" : "application/json";
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": type, ...extra } });
  }

  private problem(status: number, code: string, extra: Record<string, unknown> = {}, headers = {}) {
    return this.json(
      status,
      { type: "about:blank", title: code, status, code, request_id: "api-req", ...extra },
      headers,
    );
  }

  private issue(userId: string) {
    const a = `eyJ.access.${++this.seq}`;
    const r = `refresh-${this.seq}-${userId}`;
    this.access.set(a, userId);
    this.refresh.set(r, { user: userId, used: false });
    return { access_token: a, refresh_token: r, token_type: "Bearer", expires_in: this.accessTtl };
  }

  /** Revoca todo lo de un usuario (lo que hace la API ante un reuso o un cambio de contraseña). */
  revokeAll(userId: string) {
    for (const [t, u] of this.access) if (u === userId) this.access.delete(t);
    for (const [t, r] of this.refresh) if (r.user === userId) this.refresh.delete(t);
  }

  userFor(headers: Record<string, string>): Account | undefined {
    const token = headers.authorization?.replace(/^Bearer /, "");
    const id = token ? this.access.get(token) : undefined;
    return this.accounts.find((a) => a.id === id);
  }

  private async route(method: string, url: URL, h: Record<string, string>, body: string): Promise<Response> {
    const p = url.pathname;
    if (method === "POST" && p === "/auth/login") {
      const ip = h["x-forwarded-for"] ?? "bff-ip";
      if ((this.failuresByIp.get(ip) ?? 0) >= 5)
        return this.problem(429, "rate_limited", {}, { "Retry-After": "60" });
      const { username, password, totp } = JSON.parse(body) as Record<string, string>;
      const acc = this.accounts.find((a) => a.username === username && a.password === password);
      if (!acc) {
        this.failuresByIp.set(ip, (this.failuresByIp.get(ip) ?? 0) + 1);
        return this.problem(401, "invalid_credentials");
      }
      if (acc.mfa && !totp) return this.problem(401, "mfa_required", { mfa_required: true });
      if (acc.mfa && totp !== acc.totp) return this.problem(401, "mfa_invalid");
      return this.json(200, this.issue(acc.id), { "Set-Cookie": "api=nunca-al-navegador" });
    }
    if (method === "POST" && p === "/auth/refresh") {
      this.refreshCalls++;
      await new Promise((r) => setTimeout(r, this.refreshDelayMs));
      const { refresh_token } = JSON.parse(body) as { refresh_token: string };
      const rec = this.refresh.get(refresh_token);
      if (!rec) return this.problem(401, "unauthenticated");
      if (rec.used) {
        this.revokeAll(rec.user); // contención del reuso (ADR-014 del backend)
        return this.problem(401, "unauthenticated");
      }
      rec.used = true;
      return this.json(200, this.issue(rec.user));
    }
    if (method === "POST" && p === "/auth/logout") return new Response(null, { status: 204 });
    if (p === "/health") return this.json(200, { status: "ok", version: "t", lab_mode: false });
    if (p === "/terms") return this.json(200, { current_version: "2026-11-28" });
    if (method === "POST" && p === "/auth/register")
      return this.json(201, { id: "u-new", username: "nuevo" });

    // Todo lo demás exige sesión.
    if (this.nextAuthResponse) {
      const r = this.nextAuthResponse;
      this.nextAuthResponse = undefined;
      return r;
    }
    const user = this.userFor(h);
    if (!user) return this.problem(401, "unauthenticated");
    const me = {
      id: user.id,
      username: user.username,
      role: user.role,
      mfa_enabled: user.mfa,
      email: "x@y.z",
    };
    if (method === "GET" && p === "/me") return this.json(200, me);
    if (method === "PATCH" && p === "/me") return this.json(200, { ...me, email: JSON.parse(body).email });
    if (method === "PUT" && p === "/me/password") {
      this.revokeAll(user.id);
      return new Response(null, { status: 204 });
    }
    if (method === "GET" && p === "/projects") return this.json(200, { items: [] });
    if (method === "POST" && p.endsWith("/contracts"))
      return this.json(201, { number: 1, size: body.length });
    if (method === "GET" && p.endsWith("/events")) {
      const stream = new ReadableStream({
        start(c) {
          c.enqueue(new TextEncoder().encode('event: progress\ndata: {"percent":50}\n\n'));
          c.enqueue(new TextEncoder().encode('event: end\ndata: {"percent":100}\n\n'));
          c.close();
        },
      });
      return new Response(stream, { status: 200, headers: { "Content-Type": "text/event-stream" } });
    }
    if (method === "GET" && p.endsWith("/report")) {
      return new Response("<html><body>reporte</body></html>", {
        status: 200,
        headers: {
          "Content-Type": "text/html",
          "Content-Security-Policy": "default-src 'none'; style-src 'sha256-x'",
        },
      });
    }
    return this.json(200, { ok: true, path: p, query: url.search });
  }
}
