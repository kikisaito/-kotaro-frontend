import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONTRACT_SHA256, OPERATIONS } from "@/contract/operations.gen";
import { matchOperation } from "@/server/bff/match";

describe("contrato fijado", () => {
  const yaml = readFileSync("src/contract/openapi.yaml");

  it("el sha256 del YAML es el de los archivos generados y el de openapi.sha256", () => {
    const sha = createHash("sha256").update(yaml).digest("hex");
    expect(CONTRACT_SHA256).toBe(sha);
    expect(readFileSync("src/contract/openapi.sha256", "utf8").trim()).toBe(sha);
  });

  it("las 59 operaciones, sin repetir", () => {
    expect(OPERATIONS).toHaveLength(59);
    expect(new Set(OPERATIONS.map((o) => o.id)).size).toBe(59);
  });

  it("cada operación se encuentra con su propia ruta de ejemplo", () => {
    for (const op of OPERATIONS) {
      const path = op.path.replace(/\{([^}]+)\}/g, (_, name: string) =>
        op.params.find((p) => p.name === name)?.kind === "uuid"
          ? "3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d"
          : "7",
      );
      expect(matchOperation(op.method, path)?.op.id, `${op.method} ${path}`).toBe(op.id);
    }
  });

  it("solo login, refresh y logout son del BFF", () => {
    expect(
      OPERATIONS.filter((o) => o.bffOnly)
        .map((o) => o.id)
        .sort(),
    ).toEqual(["login", "logout", "refreshTokens"]);
  });

  it("el SSE, los binarios y el HTML se relevan como stream", () => {
    const kind = (id: string) => OPERATIONS.find((o) => o.id === id)?.response;
    expect(kind("streamRunEvents")).toBe("sse");
    for (const id of [
      "getRunReport",
      "exportFindings",
      "createProtectionPackage",
      "getContractDocument",
      "getContract",
    ]) {
      expect(kind(id), id).toBe("stream");
    }
    expect(kind("logout")).toBe("empty");
  });
});
