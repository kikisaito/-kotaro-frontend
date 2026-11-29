import path from "node:path";
import { expect, test } from "@playwright/test";
import { createdb } from "./support";

// Capturas de la documentación (fase 13), no es una prueba:
//   KOTARO_WEB_URL=https://localhost:9444 npx playwright test --grep @capturas
// Monta un proyecto real contra VAmPI (laboratorio) y guarda las pantallas en docs/capturas/.

const OUT = path.resolve(__dirname, "../../docs/capturas");
const VAMPI = process.env.VAMPI_URL ?? "http://localhost:5000";
const SPEC = process.env.VAMPI_SPEC ?? path.resolve(__dirname, "../../../kotaro/docs/openapi-vampi.yml");
const suffix = Math.random().toString(36).slice(2, 7);

test("@capturas pantallas principales", async ({ browser, request }) => {
  test.setTimeout(6 * 60_000);
  await createdb(request, VAMPI);
  const books = (
    (await (await request.get(`${VAMPI}/books/v1`)).json()) as {
      Books: { user: string; book_title: string }[];
    }
  ).Books;
  const context = await browser.newContext({
    ignoreHTTPSErrors: true,
    baseURL: process.env.KOTARO_WEB_URL,
    viewport: { width: 1280, height: 860 },
  });
  const page = await context.newPage();
  const shot = (name: string) => page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: false });

  await page.goto("/entrar");
  await shot("01-entrar");
  await page.goto("/registro");
  await page.getByLabel("Usuario").fill(`demo_${suffix}`);
  await page.getByLabel("Email").fill(`demo_${suffix}@example.com`);
  await page.getByLabel(/^Contraseña/).fill(`frase larga de demo ${suffix}`);
  await page.getByLabel("Repite la contraseña").fill(`frase larga de demo ${suffix}`);
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await page.getByLabel(/Usaré Kotaro solo sobre APIs propias/).check();
  await page.getByRole("button", { name: "Aceptar los términos" }).click();
  await expect(page).toHaveURL(/\/proyectos$/);

  await page.goto("/proyectos/nuevo");
  await page.getByLabel("Nombre").fill("API de libros (VAmPI)");
  await page.getByLabel("Descripción").fill("La API vulnerable del laboratorio.");
  await page.getByLabel("URL base de la API").fill("http://vampi-vulnerable:5000");
  await page.getByRole("button", { name: "Crear proyecto" }).click();
  await expect(page).toHaveURL(/\/verificacion$/);
  const base = page.url().replace(/\/verificacion$/, "");
  await shot("02-verificacion");
  await page.getByRole("tab", { name: "Laboratorio" }).click();
  await page.getByRole("button", { name: "Verificar el laboratorio" }).click();
  await expect(page.getByText("Propiedad verificada").first()).toBeVisible();

  await page.goto(`${base}/contrato`);
  await page.getByLabel("Archivo OpenAPI").setInputFiles(SPEC);
  await page.getByRole("button", { name: "Importar el archivo" }).click();
  await expect(page.getByText(/Versión 1:/)).toBeVisible();
  await shot("03-contrato");

  await page.goto(`${base}/politica`);
  await page.getByLabel("Seleccionar todas las que se muestran").check();
  await page.getByRole("button", { name: "Confirmar la sugerida" }).click();
  await expect(page.getByText(/operaciones actualizadas/).first()).toBeVisible();
  await page.getByRole("button", { name: "Editar GET /books/v1/{book_title}" }).click();
  const editor = page.getByRole("dialog", { name: "Política de la operación" });
  await editor.getByLabel(/^Solo el dueño/).check();
  await editor.getByLabel(/Campo del dueño/).fill("username");
  await editor.getByRole("button", { name: "Añadir parámetro" }).click();
  await editor.getByLabel("Parámetro").fill("book_title");
  await editor.getByLabel("Tipo de recurso").fill("books");
  await shot("04-politica-editor");
  await editor.getByRole("button", { name: "Confirmar la política" }).click();
  await expect(editor).toBeHidden();

  await page.goto(`${base}/identidades`);
  for (const [name, user, pw] of [
    ["Usuario 1", "name1", "pass1"],
    ["Usuario 2", "name2", "pass2"],
  ] as const) {
    await page.getByRole("button", { name: "Nueva identidad" }).click();
    const d = page.getByRole("dialog", { name: "Nueva identidad" });
    await d.getByLabel("Nombre").fill(name);
    await d.getByLabel("Operación de login").selectOption({ label: "POST /users/v1/login" });
    await d.getByLabel("Usuario de prueba").fill(user);
    await d.getByLabel("Contraseña de prueba").fill(pw);
    await d.getByRole("button", { name: "Crear identidad" }).click();
    await expect(d).toBeHidden();
    await page
      .getByRole("row", { name: new RegExp(name) })
      .getByRole("link", { name: /recursos/ })
      .click();
    await page.getByLabel("Tipo").fill("books");
    await page.getByLabel("Valor").fill(books.find((b) => b.user === user)!.book_title);
    await page.getByRole("button", { name: "Añadir recurso" }).click();
    await page.goto(`${base}/identidades`);
  }
  await shot("05-identidades");

  await page.goto(`${base}/ejecuciones/nueva`);
  await page.getByLabel("Peticiones por segundo").fill("20");
  await page.getByRole("button", { name: "Lanzar la ejecución" }).click();
  await expect(page.getByText("Completada").first()).toBeVisible({ timeout: 4 * 60_000 });
  await shot("06-ejecucion");

  await page.goto(`${base}/hallazgos`);
  await expect(page.getByText(/hallazgos · mostrando/)).toBeVisible();
  await shot("07-hallazgos");
  await page
    .getByRole("region", { name: "object_access.foreign_resource_read" })
    .getByRole("link")
    .first()
    .click();
  await expect(page.getByRole("heading", { name: "Qué hacer" })).toBeVisible();
  await shot("08-hallazgo");

  await page.goto(`${base}/ejecuciones/1/matriz`);
  await expect(page.getByRole("heading", { name: /Matriz/ })).toBeVisible();
  await shot("09-matriz");
  await page.goto(`${base}/ejecuciones/1/reporte`);
  await expect(page.getByRole("heading", { name: /Reporte/ })).toBeVisible();
  await shot("10-reporte");
  await page.goto(base);
  await shot("11-resumen-proyecto");

  await context.addCookies([{ name: "kotaro_theme", value: "dark", url: process.env.KOTARO_WEB_URL! }]);
  await page.goto(`${base}/hallazgos`);
  await expect(page.getByText(/hallazgos · mostrando/)).toBeVisible();
  await shot("12-hallazgos-oscuro");
  await context.close();
});
