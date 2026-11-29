import { afterEach, describe, expect, it } from "vitest";
import { handleBff } from "@/server/bff/forward";
import { maskIp, setLogSink } from "@/server/bff/log";
import { login } from "@/server/bff/session";
import { cookieFrom, req, setup } from "../support/bff";

afterEach(() => setLogSink(() => undefined));

describe("log del BFF", () => {
  it("enmascara la IP como la bitácora del backend", () => {
    expect(maskIp("203.0.113.7")).toBe("203.0.113.0/24");
    expect(maskIp("2001:db8:85a3:8d3:1319:8a2e:370:7348")).toBe("2001:db8:85a3::/48");
    expect(maskIp(undefined)).toBeUndefined();
    expect(maskIp("no-ip")).toBeUndefined();
  });

  it("una línea JSON por petición, con la operación y sin ningún secreto", async () => {
    const lines: string[] = [];
    setLogSink((l) => lines.push(l));
    const t = setup();
    const res = await login(
      req("/bff/session", {
        method: "POST",
        body: JSON.stringify({ username: "ana", password: "correcta-larga-1" }),
      }),
      t.deps,
    );
    const cookie = cookieFrom(res);
    const csrf = ((await res.json()) as { csrf: string }).csrf;
    t.advance(899_000); // fuerza un refresco
    await handleBff(req("/bff/me", { cookie }), t.deps);
    await handleBff(req("/bff/inventada", { cookie }), t.deps);
    await handleBff(req("/bff/me", { method: "PATCH", cookie, csrf: "otro", body: "{}" }), t.deps);
    void csrf;

    const parsed = lines.map((l) => JSON.parse(l) as Record<string, unknown>);
    expect(parsed.map((p) => p.op)).toEqual(["refreshTokens", "getMe", "unknown", "updateMe"]);
    expect(parsed[1]).toMatchObject({ logger: "bff", status: 200, user: "u-ana", ip: "203.0.113.0/24" });
    expect(parsed[2]).toMatchObject({ status: 404, code: "not_found" });
    expect(parsed[3]).toMatchObject({ status: 403, code: "csrf_failed" });
    const all = lines.join("\n");
    expect(all).not.toMatch(/eyJ|refresh-\d|correcta-larga|__Host-kotaro_sid|203\.0\.113\.7/);
  });
});
