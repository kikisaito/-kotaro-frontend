import { describe, expect, it } from "vitest";
import { buildCsp, newNonce, STATIC_SECURITY_HEADERS } from "@/lib/security/headers";

function directives(csp: string): Map<string, string[]> {
  return new Map(
    csp.split(";").map((d) => {
      const [name = "", ...values] = d.trim().split(/\s+/);
      return [name, values];
    }),
  );
}

describe("nonce", () => {
  it("es distinto en cada llamada y tiene 128 bits", () => {
    const seen = new Set(Array.from({ length: 1000 }, newNonce));
    expect(seen.size).toBe(1000);
    for (const n of seen) expect(atob(n)).toHaveLength(16);
  });
});

describe("CSP", () => {
  const nonce = newNonce();

  it("en producción no tiene ningún unsafe-* y fuerza https", () => {
    const csp = buildCsp({ nonce, dev: false });
    expect(csp).not.toMatch(/unsafe-/);
    expect(directives(csp).has("upgrade-insecure-requests")).toBe(true);
  });

  it("los scripts solo se permiten por nonce", () => {
    const d = directives(buildCsp({ nonce, dev: false }));
    expect(d.get("script-src")).toEqual([`'nonce-${nonce}'`, "'strict-dynamic'"]);
    expect(d.get("style-src")).toEqual(["'self'", `'nonce-${nonce}'`]);
  });

  it("bloquea objetos, base, marcos de terceros y formularios ajenos", () => {
    const d = directives(buildCsp({ nonce, dev: false }));
    expect(d.get("object-src")).toEqual(["'none'"]);
    expect(d.get("base-uri")).toEqual(["'none'"]);
    expect(d.get("frame-ancestors")).toEqual(["'none'"]);
    expect(d.get("form-action")).toEqual(["'self'"]);
    expect(d.get("connect-src")).toEqual(["'self'"]);
  });

  it("en desarrollo solo añade unsafe-eval (nunca unsafe-inline)", () => {
    const csp = buildCsp({ nonce, dev: true });
    expect(csp).toContain("'unsafe-eval'");
    expect(csp).not.toContain("unsafe-inline");
    expect(csp).not.toContain("upgrade-insecure-requests");
  });

  it("rechaza un nonce que podría romper la cabecera", () => {
    expect(() => buildCsp({ nonce: "abc'; script-src *", dev: false })).toThrow();
    expect(() => buildCsp({ nonce: "corto", dev: false })).toThrow();
  });
});

describe("cabeceras fijas", () => {
  it("incluyen las del gateway de la plataforma", () => {
    const keys = STATIC_SECURITY_HEADERS.map((h) => h.key);
    expect(keys).toEqual(
      expect.arrayContaining([
        "X-Content-Type-Options",
        "X-Frame-Options",
        "Referrer-Policy",
        "Cross-Origin-Opener-Policy",
        "Permissions-Policy",
      ]),
    );
  });
});
