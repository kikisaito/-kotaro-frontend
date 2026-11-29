import AxeBuilder from "@axe-core/playwright";
import { expect, type APIRequestContext, type Page } from "@playwright/test";

/**
 * Vigila una página durante una prueba: violaciones de CSP, excepciones de JS y
 * respuestas ≥ 400 del propio sitio (salvo las rutas que se indiquen).
 * Al final, `expect(problems).toEqual([])`.
 */
export function watchPage(page: Page, opts: { allowStatus?: (url: string, status: number) => boolean } = {}) {
  const problems: string[] = [];
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const t = m.text();
    // Los 4xx/5xx se vigilan abajo con su URL; aquí, el resto (CSP, errores de React…).
    if (/^Failed to load resource/.test(t)) return;
    problems.push(t);
  });
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  page.on("response", (r) => {
    const url = new URL(r.url());
    if (url.origin !== new URL(page.url() || r.url()).origin) return;
    if (r.status() >= 400 && !opts.allowStatus?.(url.pathname, r.status())) {
      problems.push(`${r.status()} ${url.pathname}`);
    }
  });
  return problems;
}

/** axe con WCAG 2.2 AA: devuelve un resumen legible de las violaciones. */
export async function axe(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  return results.violations.map(
    (v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
  );
}

export async function expectAccessible(page: Page) {
  expect(await axe(page)).toEqual([]);
}

/**
 * VAmPI recrea su BD con títulos de libro al azar y a veces repite uno (UNIQUE →
 * 500): es el blanco del laboratorio, no algo que la prueba deba fallar. Hasta 5 intentos.
 */
export async function createdb(request: APIRequestContext, vampi: string) {
  for (let i = 0; i < 5; i++) {
    if ((await request.get(`${vampi}/createdb`)).ok()) return;
  }
  throw new Error("VAmPI no recreó su BD en 5 intentos");
}
