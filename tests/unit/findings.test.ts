import { describe, expect, it } from "vitest";
import { groupFindings, readFilters, toggleInList, writeFilters } from "@/lib/findings";
import type { Finding } from "@/lib/api/types";

function f(
  id: string,
  type: string,
  title: string,
  severity: Finding["severity"] = "high",
  rule: string | null = null,
): Finding {
  return {
    id,
    module: type.split(".")[0]!,
    finding_type: type,
    rule,
    severity,
    title,
    status: "new",
    operation: null,
    identity: { id: "i", name: "A", role: "user" },
    first_run: 1,
    last_run: 1,
    occurrences: 1,
    detected_at: "2026-11-29T00:00:00Z",
    resolved_at: null,
    resolution_reason: null,
    dismissal: null,
    owasp: "API1:2023",
    cwe: null,
  };
}

describe("agrupación de hallazgos (nunca por título)", () => {
  it("dos títulos iguales de tipos distintos quedan separados", () => {
    const g = groupFindings([f("1", "a.x", "Igual"), f("2", "b.y", "Igual")]);
    expect(g).toHaveLength(2);
  });

  it("el mismo tipo con títulos distintos queda junto", () => {
    const g = groupFindings([
      f("1", "object_access.foreign_resource_read", "GET /a"),
      f("2", "object_access.foreign_resource_read", "GET /b"),
    ]);
    expect(g).toHaveLength(1);
    expect(g[0]!.items).toHaveLength(2);
  });

  it("en ZAP y Nuclei la regla separa", () => {
    const g = groupFindings([
      f("1", "zap.alert", "x", "low", "10038"),
      f("2", "zap.alert", "x", "low", "10021"),
    ]);
    expect(g).toHaveLength(2);
  });

  it("los grupos van de la más grave a la menos", () => {
    const g = groupFindings([f("1", "a", "a", "low"), f("2", "b", "b", "critical")]);
    expect(g.map((x) => x.findingType)).toEqual(["b", "a"]);
  });
});

describe("filtros en la URL", () => {
  it("ida y vuelta, normalizando las listas", () => {
    const filters = readFilters(
      new URLSearchParams("severity=high,critical,high&status=new&open=true&inventado=1"),
    );
    expect(filters).toEqual({ severity: "critical,high", status: "new", open: "true" });
    expect(writeFilters(filters)).toBe("?status=new&severity=critical%2Chigh&open=true");
  });

  it("ignora valores con forma rara", () => {
    expect(readFilters(new URLSearchParams("module=<script>&open=yes"))).toEqual({});
  });

  it("activa y desactiva un valor de una lista", () => {
    expect(toggleInList("high", "critical")).toBe("critical,high");
    expect(toggleInList("critical,high", "high")).toBe("critical");
    expect(toggleInList("high", "high")).toBeUndefined();
  });
});
