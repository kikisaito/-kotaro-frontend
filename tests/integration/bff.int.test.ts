// Integración del BFF contra la API real, a través del gateway (fase 1).
//
//   NODE_EXTRA_CA_CERTS=../kotaro/nginx/certs/localhost.pem \
//   KOTARO_WEB_URL=https://localhost:9444 npm run test:integration
//
// Crea un usuario de prueba nuevo en cada corrida. La última prueba gasta el límite
// de login de la IP local durante un minuto.
import { describe, expect, it } from "vitest";

const BASE = process.env.KOTARO_WEB_URL ?? "https://localhost:9444";
const ORIGIN = new URL(BASE).origin;
const suffix = Math.random().toString(36).slice(2, 10);
const USER = {
  username: `int_${suffix}`,
  email: `int_${suffix}@example.com`,
  password: `clave-larga-${suffix}`,
};

let cookie = "";
let csrf = "anon";
const seen: string[] = [];

async function call(path: string, init: RequestInit & { json?: unknown } = {}) {
  const headers = new Headers(init.headers);
  if (cookie) headers.set("cookie", cookie);
  const method = init.method ?? "GET";
  if (method !== "GET") {
    headers.set("origin", headers.get("origin") ?? ORIGIN);
    if (!headers.has("x-kotaro-csrf")) headers.set("x-kotaro-csrf", csrf);
  }
  let body = init.body;
  if (init.json !== undefined) {
    headers.set("content-type", "application/json");
    body = JSON.stringify(init.json);
  }
  const res = await fetch(`${BASE}${path}`, { ...init, method, headers, body, redirect: "manual" });
  const text = await res.clone().text();
  seen.push([...res.headers.entries()].map(([k, v]) => `${k}: ${v}`).join("\n") + "\n" + text);
  return res;
}

describe("BFF contra la API real", () => {
  it("registro (operación pública, con CSRF anónimo)", async () => {
    const res = await call("/bff/auth/register", { method: "POST", json: USER });
    expect(res.status).toBe(201);
  });

  it("entrar: usuario y cookie __Host- con todas sus banderas", async () => {
    const res = await call("/bff/session", {
      method: "POST",
      json: { username: USER.username, password: USER.password },
    });
    expect(res.status).toBe(200);
    const set = res.headers.get("set-cookie") ?? "";
    expect(set).toMatch(/^__Host-kotaro_sid=[^;]+; Path=\/; HttpOnly; Secure; SameSite=Strict/);
    cookie = set.split(";")[0]!;
    const view = (await res.json()) as { csrf: string; user: { username: string } };
    expect(view.user.username).toBe(USER.username);
    csrf = view.csrf;
  });

  it("perfil, términos y proyectos a través del BFF", async () => {
    const me = await call("/bff/me");
    expect(me.status).toBe(200);
    const user = (await me.json()) as { terms: { current_version: string } };
    const accept = await call("/bff/me/terms", {
      method: "POST",
      json: { version: user.terms.current_version },
    });
    expect(accept.status).toBe(200);
    const projects = await call("/bff/projects");
    expect(projects.status).toBe(200);
    expect(await projects.json()).toHaveProperty("items");
  });

  it("30 peticiones a la vez con la misma sesión", async () => {
    const all = await Promise.all(Array.from({ length: 30 }, () => call("/bff/me")));
    expect(all.every((r) => r.status === 200)).toBe(true);
  });

  it("la lista blanca no deja llegar a refresh ni a rutas inventadas", async () => {
    expect((await call("/bff/auth/refresh", { method: "POST", json: { refresh_token: "x" } })).status).toBe(
      404,
    );
    expect((await call("/bff/no-existe")).status).toBe(404);
  });

  it("CSRF: otro origen o sin token → 403", async () => {
    const evil = await call("/bff/me", {
      method: "PATCH",
      json: { email: `otro_${suffix}@example.com` },
      headers: { origin: "https://evil.example" },
    });
    expect(evil.status).toBe(403);
    const sinToken = await call("/bff/me", {
      method: "PATCH",
      json: { email: `otro_${suffix}@example.com` },
      headers: { "x-kotaro-csrf": "falso" },
    });
    expect(sinToken.status).toBe(403);
  });

  it("errores de la API con su code y el request_id del gateway", async () => {
    const res = await call("/bff/projects/3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d");
    expect(res.status).toBe(404);
    const body = (await res.json()) as { code: string; request_id: string };
    expect(body.code).toBe("not_found");
    expect(body.request_id).toBe(res.headers.get("x-request-id"));
  });

  it("salir: la sesión deja de servir", async () => {
    expect((await call("/bff/session", { method: "DELETE" })).status).toBe(204);
    const after = await call("/bff/me");
    expect(after.status).toBe(401);
  });

  it("ninguna respuesta de toda la corrida contiene un token", () => {
    const all = seen.join("\n");
    expect(all).not.toMatch(/eyJ[A-Za-z0-9_-]{10,}\./); // JWT
    expect(all).not.toMatch(/access_token|refresh_token/);
  });

  it("falsear X-Forwarded-For no evita el límite de login por IP", async () => {
    cookie = "";
    csrf = "anon";
    const statuses: number[] = [];
    for (let i = 0; i < 7; i++) {
      const res = await call("/bff/session", {
        method: "POST",
        json: { username: `nadie_${suffix}_${i}`, password: "incorrecta-larga" },
        headers: { "x-forwarded-for": `198.51.100.${i + 1}` },
      });
      statuses.push(res.status);
    }
    // El gateway sobrescribe la cabecera con la IP real: todos cuentan para la misma IP.
    expect(statuses).toContain(429);
  });
});

describe("contrato y salud a través del BFF", () => {
  it("el contrato que publica la API es el fijado en este repo", async () => {
    const { createHash } = await import("node:crypto");
    const { readFileSync } = await import("node:fs");
    const pinned = readFileSync("src/contract/openapi.sha256", "utf8").trim();
    const yaml = Buffer.from(await (await fetch(`${BASE}/bff/openapi.yaml`)).arrayBuffer());
    expect(createHash("sha256").update(yaml).digest("hex")).toBe(pinned);
    const json = await (await fetch(`${BASE}/bff/openapi.json`)).json();
    expect(json).toHaveProperty("openapi");
  });

  it("salud: la API y su BD responden", async () => {
    expect((await fetch(`${BASE}/bff/health`)).status).toBe(200);
    expect((await fetch(`${BASE}/bff/health/ready`)).status).toBe(200);
  });
});

describe("refresco real contra la API", () => {
  // Con el access token de 2 min del laboratorio (JWT_ACCESS_MINUTES=2), a los 61 s ya
  // está dentro del margen de refresco: 10 peticiones a la vez deben refrescar una vez
  // y salir todas bien (si se reusara el refresh, la API cortaría la sesión).
  it("10 peticiones simultáneas con el token a punto de vencer", async () => {
    // La prueba anterior agota a propósito el límite de login de esta IP: se espera a que pase.
    await new Promise((r) => setTimeout(r, 65_000));
    const suffix2 = Math.random().toString(36).slice(2, 9);
    const user = {
      username: `int_r_${suffix2}`,
      email: `int_r_${suffix2}@example.com`,
      password: `clave-larga-${suffix2}`,
    };
    expect((await call("/bff/auth/register", { method: "POST", json: user })).status).toBe(201);
    const res = await call("/bff/session", {
      method: "POST",
      json: { username: user.username, password: user.password },
    });
    expect(res.status).toBe(200);
    cookie = (res.headers.get("set-cookie") ?? "").split(";")[0]!;
    await new Promise((r) => setTimeout(r, 61_000));
    const all = await Promise.all(Array.from({ length: 10 }, () => call("/bff/me")));
    expect(all.map((r) => r.status)).toEqual(Array(10).fill(200));
    expect((await call("/bff/me")).status).toBe(200);
  }, 180_000);
});
