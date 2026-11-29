import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parseApiUrl } from "@/server/config";
import { apiStatus } from "@/server/health";

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

describe("KOTARO_API_URL", () => {
  it("acepta http y https internos", () => {
    expect(parseApiUrl("http://platform-api:8000").host).toBe("platform-api:8000");
    expect(parseApiUrl("https://localhost:9443").protocol).toBe("https:");
  });

  it.each([undefined, "", "ftp://x", "http://u:p@api:8000", "http://api:8000/?a=1", "http://api#x"])(
    "rechaza %s",
    (raw) => expect(() => parseApiUrl(raw)).toThrow(),
  );
});

describe("estado de la API", () => {
  beforeEach(() => vi.stubEnv("KOTARO_API_URL", "http://platform-api:8000"));
  afterEach(() => vi.unstubAllEnvs());

  it("en línea y con la BD lista", async () => {
    const calls: string[] = [];
    const fetcher = vi.fn(async (url: URL | RequestInfo) => {
      calls.push(String(url));
      return String(url).endsWith("/ready")
        ? json(200, { status: "ok" })
        : json(200, { status: "ok", version: "1.0", lab_mode: true, campo_nuevo: 1 });
    }) as unknown as typeof fetch;

    await expect(apiStatus(fetcher)).resolves.toEqual({
      ok: true,
      version: "1.0",
      labMode: true,
      ready: true,
    });
    expect(calls).toEqual(["http://platform-api:8000/health", "http://platform-api:8000/health/ready"]);
  });

  it("la BD no responde", async () => {
    const fetcher = vi.fn(async (url: URL | RequestInfo) =>
      String(url).endsWith("/ready")
        ? json(503, { code: "unavailable" })
        : json(200, { status: "ok", version: "1.0", lab_mode: false }),
    ) as unknown as typeof fetch;
    await expect(apiStatus(fetcher)).resolves.toMatchObject({ ok: true, ready: false, labMode: false });
  });

  it("respuesta inesperada", async () => {
    const fetcher = vi.fn(async () => json(200, { otra: "cosa" })) as unknown as typeof fetch;
    await expect(apiStatus(fetcher)).resolves.toEqual({ ok: false, reason: "bad_response" });
  });

  it("API caída", async () => {
    const fetcher = vi.fn(async () => {
      throw new TypeError("fetch failed");
    }) as unknown as typeof fetch;
    await expect(apiStatus(fetcher)).resolves.toEqual({ ok: false, reason: "unreachable" });
  });
});
