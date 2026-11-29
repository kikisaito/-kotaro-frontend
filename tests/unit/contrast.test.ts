import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Contraste AA de los tokens (fase 2): texto ≥ 4,5:1 sobre el papel y la superficie,
// en los dos temas. Lee los valores del propio CSS: no hay otra copia que se desincronice.

const css = readFileSync("src/app/globals.css", "utf8");

function block(selector: string): Record<string, string> {
  const at = css.indexOf(selector);
  const body = css.slice(css.indexOf("{", at) + 1, css.indexOf("}", at));
  return Object.fromEntries([...body.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

const TEXT = [
  "ink",
  "ink-soft",
  "stamp",
  "ok",
  "warn",
  "danger",
  ...["critical", "high", "medium", "low", "info"].map((s) => `sev-${s}`),
];

const themes = { claro: block(":root {"), oscuro: block(':root[data-theme="dark"]') };

describe.each(Object.entries(themes))("tema %s", (_, t) => {
  it("tiene todos los tokens", () => {
    for (const k of [...TEXT, "paper", "surface", "surface-2", "stamp-ink", "line"])
      expect(t[k], k).toBeDefined();
  });

  it.each(TEXT)("%s sobre papel, superficie y superficie-2 ≥ 4,5", (k) => {
    for (const bg of ["paper", "surface", "surface-2"]) {
      expect(contrast(t[k]!, t[bg]!), `${k} sobre ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("el texto del sello sobre el sello ≥ 4,5", () => {
    expect(contrast(t["stamp-ink"]!, t.stamp!)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(["ok", "warn", "danger"])("%s sobre su fondo lavado ≥ 4,5", (k) => {
    expect(contrast(t[k]!, t[`${k}-wash`]!)).toBeGreaterThanOrEqual(4.5);
  });

  it("los bordes fuertes se distinguen del papel (≥ 3, controles)", () => {
    expect(contrast(t["line-strong"]!, t.paper!)).toBeGreaterThanOrEqual(3);
    expect(contrast(t["line-strong"]!, t.surface!)).toBeGreaterThanOrEqual(3);
  });
});

it("el tema oscuro del sistema y el elegido son idénticos", () => {
  const media = css.slice(css.indexOf("@media (prefers-color-scheme: dark)"));
  expect(block.call(null, ':root:not([data-theme="light"])')).toEqual(themes.oscuro);
  expect(media.length).toBeGreaterThan(0);
});
