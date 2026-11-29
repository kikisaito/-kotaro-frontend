import { expect, test, type Page } from "@playwright/test";
import { axe, watchPage } from "./support";

// Fase 2: el catálogo de componentes, en los dos temas, sin violaciones de axe,
// sin errores de CSP y usable con el teclado.

// El recorrido de ejemplo enlaza a un proyecto «demo» que no existe: Next precarga esos enlaces.
const watchCsp = (page: Page) =>
  watchPage(page, { allowStatus: (path) => path.startsWith("/proyectos/demo") });

for (const theme of ["light", "dark"] as const) {
  test(`catálogo accesible en tema ${theme === "light" ? "claro" : "oscuro"}`, async ({ page, context }) => {
    await context.addCookies([
      { name: "kotaro_theme", value: theme, url: String(test.info().project.use.baseURL) },
    ]);
    const problems = watchCsp(page);
    await page.goto("/catalogo");
    await expect(page.getByRole("heading", { level: 1, name: "Catálogo de componentes" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);

    expect(await axe(page)).toEqual([]);
    expect(problems).toEqual([]);
  });
}

test("el diálogo de confirmación peligrosa atrapa el foco y exige el texto exacto", async ({ page }) => {
  await page.goto("/catalogo");
  await page.getByRole("button", { name: "Borrar…" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Borrar el proyecto" });
  await expect(dialog).toBeVisible();
  const action = dialog.getByRole("button", { name: "Borrar proyecto" });
  await expect(action).toBeDisabled();
  await dialog.getByLabel(/Escribe/).fill("API de libro");
  await expect(action).toBeDisabled();
  await dialog.getByLabel(/Escribe/).fill("API de libros");
  await expect(action).toBeEnabled();
  // Tab no sale del diálogo.
  for (let i = 0; i < 6; i++) await page.keyboard.press("Tab");
  expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("el error muestra la referencia, copiable, y la espera de Retry-After", async ({ page }) => {
  await page.goto("/catalogo");
  const alert = page.getByRole("alert").filter({ hasText: "bloqueada" });
  await expect(alert).toContainText("8741e4122a562b93");
  await expect(alert.getByRole("button", { name: "Reintentar" })).toBeDisabled();
  await expect(alert).toContainText(/Podrás volver a intentarlo en \d+ s/);
});

test("la evidencia con HTML se muestra como texto", async ({ page }) => {
  let dialogs = 0;
  page.on("dialog", async (d) => {
    dialogs++;
    await d.dismiss();
  });
  await page.goto("/catalogo");
  await expect(page.getByLabel("Evidencia de la ocurrencia").first()).toContainText(
    "<script>alert(1)</script>",
  );
  expect(dialogs).toBe(0);
});

test("el catálogo no existe en producción sin KOTARO_CATALOG", async ({ request }) => {
  test.skip(!process.env.KOTARO_WEB_URL, "solo contra el stack real");
  expect((await request.get("/catalogo")).status()).toBe(404);
});

test("se recorre con el teclado: el primer Tab lleva a «Ir al contenido»", async ({ page }) => {
  await page.goto("/catalogo");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Ir al contenido" })).toBeFocused();
});
