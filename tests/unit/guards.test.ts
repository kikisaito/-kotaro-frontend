import { describe, expect, it } from "vitest";
import { safeReturnPath } from "@/server/auth";

describe("ruta para volver tras entrar (sin redirección abierta)", () => {
  it.each(["/proyectos", "/proyectos/3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d/hallazgos?status=new", "/cuenta"])(
    "acepta %s",
    (p) => expect(safeReturnPath(p)).toBe(p),
  );

  it.each([
    "https://evil.example/",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "proyectos",
    "/bff/me",
    "/_next/static/x.js",
    "/ok\u0000",
    `/${"a".repeat(600)}`,
    "",
    undefined,
    null,
  ])("rechaza %s", (p) => expect(safeReturnPath(p as string | undefined)).toBeUndefined());
});
