import type { MemorySessionStore } from "@/server/session/store";
import { describe, expect, it } from "vitest";
import { handleBff } from "@/server/bff/forward";
import { getSession, login, logout } from "@/server/bff/session";
import { cookieFrom, req, setup } from "../support/bff";

type Ctx = ReturnType<typeof setup>;

async function signIn(t: Ctx, username = "ana", password = "correcta-larga-1") {
  const res = await login(
    req("/bff/session", { method: "POST", body: JSON.stringify({ username, password }) }),
    t.deps,
  );
  expect(res.status).toBe(200);
  const view = (await res.json()) as { csrf: string };
  return { cookie: cookieFrom(res), csrf: view.csrf, res };
}

const PID = "3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";

describe("sesión", () => {
  it("entrar devuelve el usuario y una cookie, nunca un token", async () => {
    const t = setup();
    const res = await login(
      req("/bff/session", {
        method: "POST",
        body: JSON.stringify({ username: "ana", password: "correcta-larga-1" }),
      }),
      t.deps,
    );
    const text = await res.clone().text();
    expect(res.status).toBe(200);
    expect(text).not.toMatch(/eyJ|refresh-|access_token|refresh_token/);
    const all = [...res.headers.entries()].map(([k, v]) => `${k}: ${v}`).join("\n");
    expect(all).not.toMatch(/eyJ|refresh-|api=nunca/);
    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie).toMatch(/^__Host-kotaro_sid=/);
    for (const flag of ["HttpOnly", "Secure", "SameSite=Strict", "Path=/"]) expect(cookie).toContain(flag);
    expect(JSON.parse(text)).toMatchObject({
      authenticated: true,
      user: { username: "ana" },
      mfa_session: false,
    });
  });

  it("solo reenvía los campos del login", async () => {
    const t = setup();
    await login(
      req("/bff/session", {
        method: "POST",
        body: JSON.stringify({ username: "ana", password: "correcta-larga-1", role: "admin" }),
      }),
      t.deps,
    );
    const sent = t.api.received.find((r) => r.path === "/auth/login");
    expect(JSON.parse(sent!.body)).toEqual({ username: "ana", password: "correcta-larga-1" });
  });

  it("los errores del login pasan tal cual (mfa_required, invalid_credentials)", async () => {
    const t = setup();
    const mfa = await login(
      req("/bff/session", {
        method: "POST",
        body: JSON.stringify({ username: "root", password: "correcta-larga-2" }),
      }),
      t.deps,
    );
    expect(mfa.status).toBe(401);
    expect(await mfa.json()).toMatchObject({ code: "mfa_required" });
    const bad = await login(
      req("/bff/session", { method: "POST", body: JSON.stringify({ username: "ana", password: "mal" }) }),
      t.deps,
    );
    expect(await bad.json()).toMatchObject({ code: "invalid_credentials" });
    expect(bad.headers.get("set-cookie")).toBeNull();
  });

  it("con el segundo factor, la sesión lo recuerda", async () => {
    const t = setup();
    const res = await login(
      req("/bff/session", {
        method: "POST",
        body: JSON.stringify({ username: "root", password: "correcta-larga-2", totp: "123456" }),
      }),
      t.deps,
    );
    expect(await res.json()).toMatchObject({ mfa_session: true, user: { role: "admin" } });
  });

  it("entrar de nuevo invalida la sesión anterior (fijación)", async () => {
    const t = setup();
    const first = await signIn(t);
    const second = await login(
      req("/bff/session", {
        method: "POST",
        body: JSON.stringify({ username: "ana", password: "correcta-larga-1" }),
        cookie: first.cookie,
        csrf: first.csrf,
      }),
      t.deps,
    );
    expect(cookieFrom(second)).not.toBe(first.cookie);
    const old = await handleBff(req("/bff/me", { cookie: first.cookie }), t.deps);
    expect(old.status).toBe(401);
  });

  it("GET /bff/session sin sesión y con una cookie alterada", async () => {
    const t = setup();
    const { cookie } = await signIn(t);
    expect(await (await getSession(req("/bff/session"), t.deps)).json()).toEqual({ authenticated: false });
    const tampered = await getSession(req("/bff/session", { cookie: cookie.slice(0, -2) + "xx" }), t.deps);
    expect(await tampered.json()).toEqual({ authenticated: false });
    expect(tampered.headers.get("set-cookie")).toContain("Max-Age=0");
  });

  it("salir borra la sesión y cierra la de la API", async () => {
    const t = setup();
    const { cookie, csrf } = await signIn(t);
    const res = await logout(req("/bff/session", { method: "DELETE", cookie, csrf }), t.deps);
    expect(res.status).toBe(204);
    expect(res.headers.get("set-cookie")).toContain("Max-Age=0");
    expect(t.api.received.some((r) => r.path === "/auth/logout" && r.body.includes("refresh-"))).toBe(true);
    expect((t.deps.store as MemorySessionStore).size()).toBe(0);
  });

  it("la sesión vence por inactividad", async () => {
    const t = setup();
    const { cookie } = await signIn(t);
    t.advance(31 * 60_000);
    const res = await handleBff(req("/bff/me", { cookie }), t.deps);
    expect(await res.json()).toMatchObject({ code: "session_expired" });
  });
});

describe("refresco serializado", () => {
  it("50 peticiones simultáneas con el access vencido = un solo refresh", async () => {
    const t = setup();
    const { cookie } = await signIn(t);
    t.advance(899_000); // le queda 1 s: dentro del margen
    const all = await Promise.all(
      Array.from({ length: 50 }, () => handleBff(req("/bff/me", { cookie }), t.deps)),
    );
    expect(all.map((r) => r.status)).toEqual(Array(50).fill(200));
    expect(t.api.refreshCalls).toBe(1);
    // Y el refresh viejo nunca se reusó (si no, la API habría revocado todo).
    const refreshes = t.api.received.filter((r) => r.path === "/auth/refresh").map((r) => r.body);
    expect(new Set(refreshes).size).toBe(refreshes.length);
  });

  it("un 401 inesperado: un refresco y un reintento", async () => {
    const t = setup();
    const { cookie } = await signIn(t);
    t.api.nextAuthResponse = new Response(
      JSON.stringify({ type: "about:blank", title: "x", status: 401, code: "unauthenticated" }),
      { status: 401, headers: { "Content-Type": "application/problem+json" } },
    );
    const res = await handleBff(req("/bff/me", { cookie }), t.deps);
    expect(res.status).toBe(200);
    expect(t.api.refreshCalls).toBe(1);
  });

  it("si la API rechaza el refresh (reuso, revocado), la sesión termina", async () => {
    const t = setup();
    const { cookie } = await signIn(t);
    t.api.revokeAll("u-ana");
    t.advance(899_000);
    const res = await handleBff(req("/bff/me", { cookie }), t.deps);
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ code: "session_expired" });
    expect(res.headers.get("x-kotaro-session")).toBe("ended");
    expect(res.headers.get("set-cookie")).toContain("Max-Age=0");
    expect((t.deps.store as MemorySessionStore).size()).toBe(0);
  });

  it("un 401 que no es de autenticación (mfa_required) no refresca", async () => {
    const t = setup();
    const { cookie } = await signIn(t);
    t.api.nextAuthResponse = new Response(
      JSON.stringify({ type: "about:blank", title: "x", status: 401, code: "mfa_invalid" }),
      { status: 401, headers: { "Content-Type": "application/problem+json" } },
    );
    const res = await handleBff(req("/bff/me", { cookie }), t.deps);
    expect(await res.json()).toMatchObject({ code: "mfa_invalid" });
    expect(t.api.refreshCalls).toBe(0);
  });
});

describe("lista blanca", () => {
  const bad = [
    "/bff/auth/refresh",
    "/bff/auth/login",
    "/bff/auth/logout",
    "/bff/admin/../auth/refresh",
    "/bff/projects/%2e%2e/auth/refresh",
    "/bff/projects/" + PID + "%2Fcontracts",
    "/bff//projects",
    "/bff/projects/" + PID + ";x",
    "/bff/projects/no-es-un-uuid",
    "/bff/projects/" + PID + "/runs/-1",
    "/bff/projects/" + PID + "/runs/1e3",
    "/bff/PROJECTS",
    "/bff/projects/",
    "/bff/inventada",
    "/bff/projects/" + PID + "/runs/1/events/extra",
  ];

  it.each(bad)("%s → 404 sin llamar a la API", async (path) => {
    const t = setup();
    const { cookie } = await signIn(t);
    const before = t.api.received.length;
    const res = await handleBff(req(path, { cookie }), t.deps);
    expect(res.status).toBe(404);
    expect(t.api.received.length).toBe(before);
  });

  it("un método que la operación no declara → 404", async () => {
    const t = setup();
    const { cookie, csrf } = await signIn(t);
    const res = await handleBff(
      req("/bff/me/password", { method: "POST", cookie, csrf, body: "{}" }),
      t.deps,
    );
    expect(res.status).toBe(404);
  });

  it("solo pasan los parámetros de query declarados", async () => {
    const t = setup();
    const { cookie } = await signIn(t);
    await handleBff(
      req(`/bff/projects/${PID}/findings?status=new&severity=high&inventado=1&limit=5`, { cookie }),
      t.deps,
    );
    expect(t.api.received.at(-1)!.path).toBe(`/projects/${PID}/findings?status=new&severity=high&limit=5`);
  });

  it("sin sesión, una operación autenticada no llega a la API", async () => {
    const t = setup();
    const res = await handleBff(req("/bff/projects"), t.deps);
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ code: "unauthenticated" });
    expect(t.api.received).toHaveLength(0);
  });

  it("las públicas funcionan sin sesión", async () => {
    const t = setup();
    expect((await handleBff(req("/bff/terms"), t.deps)).status).toBe(200);
  });
});

describe("cabeceras", () => {
  it("a la API: Authorization de la sesión, nunca la cookie del navegador", async () => {
    const t = setup();
    const { cookie } = await signIn(t);
    await handleBff(
      req("/bff/projects", { cookie, headers: { authorization: "Bearer del-navegador" } }),
      t.deps,
    );
    const sent = t.api.received.at(-1)!;
    expect(sent.headers.cookie).toBeUndefined();
    expect(sent.headers.authorization).toMatch(/^Bearer eyJ\.access\./);
    expect(sent.headers["x-request-id"]).toBe("gateway-req-0001");
  });

  it("al navegador: nunca Set-Cookie de la API, siempre no-store y una CSP", async () => {
    const t = setup();
    const { cookie } = await signIn(t);
    const res = await handleBff(req("/bff/projects", { cookie }), t.deps);
    expect(res.headers.get("set-cookie")).toBeNull();
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("content-security-policy")).toBe("default-src 'none'; frame-ancestors 'none'");
  });

  it("la CSP propia del reporte HTML pasa", async () => {
    const t = setup();
    const { cookie } = await signIn(t);
    const res = await handleBff(req(`/bff/projects/${PID}/runs/1/report?format=html`, { cookie }), t.deps);
    expect(res.headers.get("content-security-policy")).toBe("default-src 'none'; style-src 'sha256-x'");
    expect(await res.text()).toContain("reporte");
  });
});

describe("IP real (ADR-002)", () => {
  it("reenvía el X-Forwarded-For del gateway (un solo valor, el último)", async () => {
    const t = setup();
    await handleBff(req("/bff/terms", { headers: { "x-forwarded-for": "1.1.1.1, 203.0.113.9" } }), t.deps);
    expect(t.api.received.at(-1)!.headers["x-forwarded-for"]).toBe("203.0.113.9");
  });

  it("sin TRUST_PROXY no reenvía nada (el navegador podría falsearla)", async () => {
    const t = setup({ trustProxy: false });
    await handleBff(req("/bff/terms"), t.deps);
    expect(t.api.received.at(-1)!.headers["x-forwarded-for"]).toBeUndefined();
  });

  it("un valor que no es una IP no se reenvía", async () => {
    const t = setup();
    await handleBff(req("/bff/terms", { headers: { "x-forwarded-for": "no-soy-ip" } }), t.deps);
    expect(t.api.received.at(-1)!.headers["x-forwarded-for"]).toBeUndefined();
  });

  it("con la API en otra red (Vercel → Railway), la IP va firmada y no en X-Forwarded-For", async () => {
    const key = "k".repeat(40);
    const t = setup({ apiClientIpKey: key });
    await handleBff(req("/bff/terms", { headers: { "x-forwarded-for": "203.0.113.9" } }), t.deps);
    const h = t.api.received.at(-1)!.headers;
    expect(h["x-kotaro-client-ip"]).toBe("203.0.113.9");
    expect(h["x-kotaro-bff-key"]).toBe(key);
    expect(h["x-forwarded-for"]).toBeUndefined();
  });

  it("la clave no se manda si no hay IP de usuario", async () => {
    const t = setup({ apiClientIpKey: "k".repeat(40), trustProxy: false });
    await handleBff(req("/bff/terms"), t.deps);
    expect(t.api.received.at(-1)!.headers["x-kotaro-bff-key"]).toBeUndefined();
  });

  it("cinco logins fallidos desde una IP bloquean esa IP y no otra", async () => {
    const t = setup();
    const attempt = (ip: string) =>
      login(
        req("/bff/session", {
          method: "POST",
          body: JSON.stringify({ username: "ana", password: "mal" }),
          headers: { "x-forwarded-for": ip },
        }),
        t.deps,
      );
    for (let i = 0; i < 5; i++) await attempt("198.51.100.1");
    expect((await attempt("198.51.100.1")).status).toBe(429);
    expect((await attempt("198.51.100.2")).status).toBe(401);
  });
});

describe("CSRF", () => {
  it("sin Origin ni Sec-Fetch-Site, con otro Origin, sin cabecera o con otra → 403", async () => {
    const t = setup();
    const { cookie, csrf } = await signIn(t);
    const body = JSON.stringify({ email: "n@x.y" });
    const cases = [
      req("/bff/me", { method: "PATCH", body, cookie, csrf, origin: null }),
      req("/bff/me", { method: "PATCH", body, cookie, csrf, origin: "https://evil.example" }),
      req("/bff/me", { method: "PATCH", body, cookie, csrf: null }),
      req("/bff/me", { method: "PATCH", body, cookie, csrf: "otro" }),
    ];
    for (const r of cases) {
      const res = await handleBff(r, t.deps);
      expect(res.status).toBe(403);
      expect(await res.json()).toMatchObject({ code: "csrf_failed" });
    }
    const ok = await handleBff(req("/bff/me", { method: "PATCH", body, cookie, csrf }), t.deps);
    expect(ok.status).toBe(200);
  });

  it("Sec-Fetch-Site: same-origin vale como origen", async () => {
    const t = setup();
    const { cookie, csrf } = await signIn(t);
    const res = await handleBff(
      req("/bff/me", {
        method: "PATCH",
        body: JSON.stringify({ email: "n@x.y" }),
        cookie,
        csrf,
        origin: null,
        headers: { "sec-fetch-site": "same-origin" },
      }),
      t.deps,
    );
    expect(res.status).toBe(200);
  });

  it("entrar también exige el origen", async () => {
    const t = setup();
    const res = await login(
      req("/bff/session", {
        method: "POST",
        body: JSON.stringify({ username: "ana", password: "correcta-larga-1" }),
        origin: "https://evil.example",
      }),
      t.deps,
    );
    expect(res.status).toBe(403);
  });
});

describe("cuerpos y respuestas", () => {
  it("límite de 16 KB en general", async () => {
    const t = setup();
    const { cookie, csrf } = await signIn(t);
    const res = await handleBff(
      req("/bff/me", { method: "PATCH", cookie, csrf, body: JSON.stringify({ email: "x".repeat(17_000) }) }),
      t.deps,
    );
    expect(res.status).toBe(413);
  });

  it("el contrato admite 5 MB en YAML", async () => {
    const t = setup();
    const { cookie, csrf } = await signIn(t);
    const yaml = "openapi: 3.0.0\n" + "#".repeat(5 * 1024 * 1024);
    const res = await handleBff(
      req(`/bff/projects/${PID}/contracts`, {
        method: "POST",
        cookie,
        csrf,
        body: new TextEncoder().encode(yaml),
        headers: { "content-type": "application/yaml" },
      }),
      t.deps,
    );
    expect(res.status).toBe(201);
    expect(t.api.received.at(-1)!.headers["content-type"]).toBe("application/yaml");
  });

  it("un tipo de contenido que la operación no declara → 415", async () => {
    const t = setup();
    const { cookie, csrf } = await signIn(t);
    const res = await handleBff(
      req("/bff/me", {
        method: "PATCH",
        cookie,
        csrf,
        body: "<x/>",
        headers: { "content-type": "text/xml" },
      }),
      t.deps,
    );
    expect(res.status).toBe(415);
  });

  it("el SSE se releva como stream", async () => {
    const t = setup();
    const { cookie } = await signIn(t);
    const res = await handleBff(req(`/bff/projects/${PID}/runs/3/events`, { cookie }), t.deps);
    expect(res.headers.get("content-type")).toBe("text/event-stream");
    expect(res.headers.get("x-accel-buffering")).toBe("no");
    expect(await res.text()).toContain("event: end");
  });

  it("cambiar la contraseña termina también la sesión del BFF", async () => {
    const t = setup();
    const { cookie, csrf } = await signIn(t);
    const res = await handleBff(
      req("/bff/me/password", {
        method: "PUT",
        cookie,
        csrf,
        body: JSON.stringify({ current_password: "correcta-larga-1", password: "otra-mas-larga-1" }),
      }),
      t.deps,
    );
    expect(res.status).toBe(204);
    expect(res.headers.get("x-kotaro-session")).toBe("ended");
    expect(res.headers.get("set-cookie")).toContain("Max-Age=0");
    expect((t.deps.store as MemorySessionStore).size()).toBe(0);
  });

  it("updateMe actualiza el usuario de la sesión", async () => {
    const t = setup();
    const { cookie, csrf } = await signIn(t);
    await handleBff(
      req("/bff/me", { method: "PATCH", cookie, csrf, body: JSON.stringify({ email: "nuevo@x.y" }) }),
      t.deps,
    );
    const view = await (await getSession(req("/bff/session", { cookie }), t.deps)).json();
    expect(view.user.email).toBe("nuevo@x.y");
  });

  it("la API caída → 502 unavailable con request_id", async () => {
    const t = setup();
    t.deps.fetch = (async () => {
      throw new TypeError("fetch failed");
    }) as typeof fetch;
    const res = await handleBff(req("/bff/terms"), t.deps);
    expect(res.status).toBe(502);
    expect(await res.json()).toMatchObject({ code: "unavailable", request_id: "gateway-req-0001" });
  });
});
