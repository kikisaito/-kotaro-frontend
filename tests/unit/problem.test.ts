import { describe, expect, it } from "vitest";
import { ApiError, problemFromResponse } from "@/lib/api/problem";
import { retryDelay, shouldRetry } from "@/lib/api/query";

const problem = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(typeof body === "string" ? body : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/problem+json", ...headers },
  });

describe("problem+json → ApiError", () => {
  it("toma code, request_id, errors, Retry-After y los campos extra", async () => {
    const err = await problemFromResponse(
      problem(
        409,
        {
          type: "urn:x",
          title: "Términos",
          status: 409,
          code: "terms_outdated",
          request_id: "r1",
          current_version: "v2",
        },
        { "Retry-After": "7" },
      ),
    );
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 409, code: "terms_outdated", requestId: "r1", retryAfter: 7 });
    expect(err.detail("current_version")).toBe("v2");
  });

  it("errores por campo del 422", async () => {
    const err = await problemFromResponse(
      problem(422, {
        code: "validation_error",
        title: "x",
        status: 422,
        errors: [{ field: "email", msg: "inválido" }],
      }),
    );
    expect(err.errors).toEqual([{ field: "email", msg: "inválido" }]);
  });

  it("un cuerpo que no es JSON (502 de un proxy) da el genérico por estado", async () => {
    const err = await problemFromResponse(
      new Response("<html>bad gateway</html>", { status: 502, headers: { "X-Request-ID": "gw" } }),
    );
    expect(err).toMatchObject({ code: "unavailable", requestId: "gw" });
  });

  it("un code con forma rara se ignora", async () => {
    const err = await problemFromResponse(problem(404, { code: "<script>", title: "x", status: 404 }));
    expect(err.code).toBe("not_found");
  });

  it("campos desconocidos no rompen nada (regla D2)", async () => {
    const err = await problemFromResponse(
      problem(400, { code: "nuevo_codigo", title: "x", status: 400, extra: [1] }),
    );
    expect(err.code).toBe("nuevo_codigo");
  });
});

describe("reintentos", () => {
  const e = (code: string, retryAfter?: number) => new ApiError({ status: 0, code, title: "", retryAfter });

  it("solo red, servicio caído y límite; nunca un 4xx de negocio", () => {
    expect(shouldRetry(0, e("unavailable"))).toBe(true);
    expect(shouldRetry(0, e("network_error"))).toBe(true);
    expect(shouldRetry(2, e("unavailable"))).toBe(false);
    for (const code of ["validation_error", "conflict", "run_active", "unauthenticated", "session_expired"]) {
      expect(shouldRetry(0, e(code))).toBe(false);
    }
  });

  it("respeta Retry-After", () => {
    expect(retryDelay(0, e("rate_limited", 12))).toBe(12_000);
    expect(retryDelay(5, e("unavailable"))).toBe(8000);
  });
});
