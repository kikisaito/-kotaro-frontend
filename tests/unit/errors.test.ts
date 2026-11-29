import { describe, expect, it } from "vitest";
import { ERROR_MESSAGES, errorMessage, KNOWN_CODES } from "@/i18n/errors";
import { entry, SEVERITY } from "@/i18n/labels";
import { formatDuration, formatRelative } from "@/lib/format";

describe("mensajes de error", () => {
  it("cada código conocido tiene su mensaje, sin repetir", () => {
    expect(new Set(KNOWN_CODES).size).toBe(KNOWN_CODES.length);
    for (const c of KNOWN_CODES) expect(ERROR_MESSAGES[c], c).toMatch(/\S{3}/);
  });

  it("incluye los 52 de la guía del backend, too_many_streams y los del BFF", () => {
    expect(KNOWN_CODES.length).toBe(52 + 1 + 3);
  });

  it("ningún mensaje se disculpa", () => {
    for (const m of Object.values(ERROR_MESSAGES)) expect(m).not.toMatch(/lo sentimos|disculpa|perdón/i);
  });

  it("un código desconocido cae en el genérico de su estado (regla D2)", () => {
    expect(errorMessage("codigo_del_futuro", 409)).toBe(ERROR_MESSAGES.conflict);
    expect(errorMessage("codigo_del_futuro", 503)).toBe(ERROR_MESSAGES.unavailable);
    expect(errorMessage("codigo_del_futuro")).toBe(ERROR_MESSAGES.bad_request);
  });
});

describe("enums", () => {
  it("un valor nuevo se muestra como «otro», nunca rompe", () => {
    expect(entry(SEVERITY, "high")).toMatchObject({ label: "Alta", tone: "high" });
    expect(entry(SEVERITY, "catastrófica")).toMatchObject({ label: "Otro (catastrófica)", tone: "neutral" });
    expect(entry(SEVERITY, undefined).label).toBe("Otro");
  });
});

describe("formatos", () => {
  it("duraciones y fechas relativas", () => {
    expect(formatDuration(42)).toBe("42 s");
    expect(formatDuration(200)).toBe("3 min 20 s");
    expect(formatDuration(3700)).toBe("1 h 1 min");
    expect(formatRelative(new Date(Date.now() - 5 * 60_000).toISOString())).toMatch(/5 minutos/);
    expect(formatRelative("no-es-fecha")).toBe("—");
  });
});
