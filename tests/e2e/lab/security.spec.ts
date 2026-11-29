import { expect, test, type Page } from "@playwright/test";
import { watchPage } from "../support";

// Fase 11 contra el stack real (@lab): los datos que vuelven de la API (escritos por
// el usuario o por la API auditada) nunca se ejecutan; la app no carga en un marco
// ajeno; y nada se puede hacer desde otro origen.

const suffix = Math.random().toString(36).slice(2, 9);
const USER = `e2e_sec_${suffix}`;
const PASSWORD = `frase larga de prueba ${suffix}`;

// Cargas típicas: etiquetas, atributos de evento, javascript:, SVG, plantillas.
const PAYLOADS = [
  `<img src=x onerror=alert("img")>`,
  `"><svg onload=alert("svg")>`,
  `<script>alert("script")</script>`,
  `javascript:alert("js")`,
  `{{constructor.constructor('alert(1)')()}}`,
];

test.describe.configure({ mode: "serial" });

let page: Page;
let problems: string[] = [];
let dialogs = 0;

test.beforeAll(async ({ browser }) => {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, baseURL: process.env.KOTARO_WEB_URL });
  page = await context.newPage();
  problems = watchPage(page, { allowStatus: (p) => p.startsWith("/bff/") });
  page.on("dialog", async (d) => {
    dialogs++;
    await d.dismiss();
  });
  await page.goto("/registro");
  await page.getByLabel("Usuario").fill(USER);
  await page.getByLabel("Email").fill(`${USER}@example.com`);
  await page.getByLabel(/^Contraseña/).fill(PASSWORD);
  await page.getByLabel("Repite la contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await page.getByLabel(/Usaré Kotaro solo sobre APIs propias/).check();
  await page.getByRole("button", { name: "Aceptar los términos" }).click();
  await expect(page).toHaveURL(/\/proyectos$/);
});

test.afterAll(async () => {
  await page.context().close();
});

test("@lab fase 11: cargas XSS en proyecto, contrato e identidad se ven como texto", async () => {
  test.setTimeout(120_000);
  const name = PAYLOADS[0]!;
  await page.goto("/proyectos/nuevo");
  await page.getByLabel("Nombre").fill(name);
  await page.getByLabel("Descripción").fill(PAYLOADS.join("\n"));
  await page.getByLabel("URL base de la API").fill("http://vampi-vulnerable:5000");
  await page.getByRole("button", { name: "Crear proyecto" }).click();
  await expect(page).toHaveURL(/\/verificacion$/);
  const base = page.url().replace(/\/verificacion$/, "");

  // Resumen: nombre y descripción, literales.
  await page.goto(base);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  for (const p of PAYLOADS) await expect(page.getByText(p, { exact: false }).first()).toBeVisible();

  // Un contrato con título y operationId maliciosos.
  await page.goto(`${base}/verificacion`);
  await page.getByRole("tab", { name: "Laboratorio" }).click();
  await page.getByRole("button", { name: "Verificar el laboratorio" }).click();
  await page.goto(`${base}/contrato`);
  await page.getByRole("tab", { name: "Pegar" }).click();
  const spec = {
    openapi: "3.0.3",
    info: { title: PAYLOADS[2], version: "1" },
    paths: {
      "/items": { get: { operationId: PAYLOADS[1], responses: { "200": { description: PAYLOADS[0] } } } },
    },
  };
  await page.getByLabel("Contenido del contrato").fill(JSON.stringify(spec));
  await page.getByRole("button", { name: "Importar el texto" }).click();
  await expect(page.getByText(PAYLOADS[2]!, { exact: false }).first()).toBeVisible();
  await page.goto(`${base}/politica`);
  await expect(page.getByText(PAYLOADS[1]!).first()).toBeVisible();

  // Una identidad con nombre malicioso.
  await page.goto(`${base}/identidades`);
  await page.getByRole("button", { name: "Nueva identidad" }).click();
  const dialog = page.getByRole("dialog", { name: "Nueva identidad" });
  await dialog.getByLabel("Nombre").fill(PAYLOADS[1]!.slice(0, 60));
  await dialog.getByLabel("Cómo se autentica").selectOption("bearer");
  await dialog.getByLabel("Token").fill("token-de-prueba-123456");
  await dialog.getByRole("button", { name: "Crear identidad" }).click();
  await expect(page.getByRole("table", { name: "Identidades del proyecto" })).toContainText(
    PAYLOADS[1]!.slice(0, 20),
  );

  // Ningún diálogo de alert, ningún error de CSP, ningún elemento inyectado.
  expect(dialogs).toBe(0);
  expect(await page.locator("img[src='x'], svg[onload]").count()).toBe(0);
  expect(problems.filter((p) => /Content Security Policy|pageerror/.test(p))).toEqual([]);
});

test("@lab fase 11: la app no se deja enmarcar desde otro origen", async ({ browser }) => {
  const context = await browser.newContext({ ignoreHTTPSErrors: true });
  const evil = await context.newPage();
  const target = `${process.env.KOTARO_WEB_URL}/entrar`;
  await evil.setContent(`<iframe id="f" src="${target}" width="600" height="400"></iframe>`);
  await evil.waitForTimeout(2000);
  const frame = evil.frames().find((f) => f.url().startsWith(target));
  // Con frame-ancestors 'none' y X-Frame-Options DENY, el marco no carga la página.
  const loaded = frame
    ? await frame
        .locator("h1")
        .count()
        .catch(() => 0)
    : 0;
  expect(loaded).toBe(0);
  await context.close();
});

test("@lab fase 11: una petición desde otro origen no cambia nada (CSRF)", async () => {
  // Con la sesión del usuario en este navegador, otra página intenta crear un proyecto.
  const status = await page.evaluate(async (origin) => {
    const res = await fetch(`${origin}/bff/projects`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json", "X-Kotaro-CSRF": "anon" },
      body: JSON.stringify({ name: "csrf", base_url: "http://vampi-vulnerable:5000" }),
    });
    return res.status;
  }, process.env.KOTARO_WEB_URL);
  // Mismo origen pero token CSRF equivocado: 403.
  expect(status).toBe(403);
});
