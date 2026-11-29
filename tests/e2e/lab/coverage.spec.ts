import { expect, test, type Page } from "@playwright/test";
import * as OTPAuth from "otpauth";
import { axe, createdb, watchPage } from "../support";

// Fase 12 (@lab): lo que no ejercen los demás recorridos, para que el log del BFF
// muestre las 59 operaciones del contrato (scripts/op-coverage.mjs). Todo desde la
// interfaz, como lo haría el analista.

const suffix = Math.random().toString(36).slice(2, 9);
const USER = `e2e_cov_${suffix}`;
const PASSWORD = `frase larga de prueba ${suffix}`;
const PROJECT = `Cobertura ${suffix}`;
let secret = "";
let lastCode = "";

test.describe.configure({ mode: "serial" });

let page: Page;
let problems: string[] = [];
let base = "";

async function freshCode(): Promise<string> {
  const totp = new OTPAuth.TOTP({ secret: OTPAuth.Secret.fromBase32(secret), digits: 6, period: 30 });
  for (;;) {
    const code = totp.generate();
    const left = 30 - (Math.floor(Date.now() / 1000) % 30);
    if (code !== lastCode && left > 3) return (lastCode = code);
    await new Promise((r) => setTimeout(r, (left + 1) * 1000));
  }
}

test.beforeAll(async ({ browser, request }) => {
  await createdb(request, `${process.env.VAMPI_URL ?? "http://localhost:5000"}`);
  const context = await browser.newContext({ ignoreHTTPSErrors: true, baseURL: process.env.KOTARO_WEB_URL });
  page = await context.newPage();
  // 4xx de /bff: el primer paso del login con MFA (401 mfa_required) y errores de negocio esperados.
  // y los 404 hacia el proyecto que la propia prueba borra (precargas de su recorrido).
  problems = watchPage(page, {
    allowStatus: (p, s) => p.startsWith("/bff/") || (s === 404 && p.startsWith("/proyectos/")),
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

test("@lab cobertura: proyecto editado y contrato desde una URL", async () => {
  await page.goto("/proyectos/nuevo");
  await page.getByLabel("Nombre").fill(PROJECT);
  await page.getByLabel("URL base de la API").fill("http://vampi-vulnerable:5000");
  await page.getByRole("button", { name: "Crear proyecto" }).click();
  await expect(page).toHaveURL(/\/verificacion$/);
  base = page.url().replace(/\/verificacion$/, "");
  await page.getByRole("tab", { name: "Laboratorio" }).click();
  await page.getByRole("button", { name: "Verificar el laboratorio" }).click();
  await expect(page.getByText("Propiedad verificada").first()).toBeVisible();

  // updateProject
  await page.goto(base);
  await page.getByRole("button", { name: "Editar datos" }).click();
  await page.getByLabel("Descripción").fill("Proyecto para la cobertura de operaciones.");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Proyecto para la cobertura de operaciones.")).toBeVisible();

  // importContractFromUrl, getContractVersion, getContractDocument
  await page.goto(`${base}/contrato`);
  await page.getByRole("tab", { name: "Desde una URL" }).click();
  await page.getByLabel("URL del contrato").fill("http://vampi-vulnerable:5000/openapi.json");
  await page.getByRole("button", { name: "Importar desde la URL" }).click();
  await expect(page.getByText(/Versión 1: .*operaciones/)).toBeVisible();
  await page.getByRole("link", { name: "#1" }).click();
  await expect(page.getByRole("heading", { name: "Versión 1 del contrato" })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  const doc = page.waitForEvent("download");
  await page.getByRole("link", { name: "Descargar el documento original" }).click();
  expect((await doc).suggestedFilename()).toBeTruthy();

  await page.goto(`${base}/politica`);
  await page.getByLabel("Seleccionar todas las que se muestran").check();
  await page.getByRole("button", { name: "Confirmar la sugerida" }).click();
  await expect(page.getByText(/operaciones actualizadas/).first()).toBeVisible();
});

test("@lab cobertura: identidades y recursos editados, movidos y borrados", async () => {
  await page.goto(`${base}/identidades`);
  for (const [name, user, pw] of [
    ["Uno", "name1", "pass1"],
    ["Dos", "name2", "pass2"],
  ] as const) {
    await page.getByRole("button", { name: "Nueva identidad" }).click();
    const dialog = page.getByRole("dialog", { name: "Nueva identidad" });
    await dialog.getByLabel("Nombre").fill(name);
    await dialog.getByLabel("Operación de login").selectOption({ label: "POST /users/v1/login" });
    await dialog.getByLabel("Usuario de prueba").fill(user);
    await dialog.getByLabel("Contraseña de prueba").fill(pw);
    await dialog.getByRole("button", { name: "Crear identidad" }).click();
    await expect(dialog).toBeHidden();
  }
  const table = page.getByRole("table", { name: "Identidades del proyecto" });

  // updateIdentity: renombrar sin tocar la credencial.
  await table.getByRole("row", { name: /Dos/ }).getByRole("button", { name: "Editar" }).click();
  const edit = page.getByRole("dialog", { name: "Editar Dos" });
  await edit.getByLabel("Nombre").fill("Dos bis");
  await edit.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(table).toContainText("Dos bis");

  // createResource, updateResource (pasar a otra identidad), deleteResource
  await table
    .getByRole("row", { name: /Uno/ })
    .getByRole("link", { name: /recursos/ })
    .click();
  await page.getByLabel("Tipo").fill("books");
  await page.getByLabel("Valor").fill(`libro-${suffix}`);
  await page.getByRole("button", { name: "Añadir recurso" }).click();
  await expect(page.getByRole("table")).toContainText(`libro-${suffix}`);
  await page.getByLabel(`Pasar books libro-${suffix} a otra identidad`).selectOption({ label: "Dos bis" });
  await expect(page.getByText("Sin recursos")).toBeVisible();
  await page.goto(`${base}/identidades`);
  await table
    .getByRole("row", { name: /Dos bis/ })
    .getByRole("link", { name: /recursos/ })
    .click();
  await page.getByRole("button", { name: `Quitar books libro-${suffix}` }).click();
  await expect(page.getByText("Sin recursos")).toBeVisible();

  // deleteIdentity
  await page.goto(`${base}/identidades`);
  await table
    .getByRole("row", { name: /Dos bis/ })
    .getByRole("button", { name: "Borrar…" })
    .click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Borrar identidad" }).click();
  await expect(table.getByRole("row", { name: /Dos bis/ })).toHaveCount(0);
});

test("@lab cobertura: repetir una ejecución", async () => {
  test.setTimeout(5 * 60_000);
  await page.goto(`${base}/ejecuciones/nueva`);
  await page.getByLabel("Peticiones por segundo").fill("20");
  await page.getByRole("button", { name: "Lanzar la ejecución" }).click();
  await expect(page.getByText("Completada").first()).toBeVisible({ timeout: 4 * 60_000 });
  await page.getByRole("button", { name: "Repetir" }).click();
  // La API no guarda repeat_of (solo lo devuelve al crear): se comprueba que es la #2.
  await expect(page.getByRole("heading", { name: "Ejecución #2" })).toBeVisible();
  await expect(page.getByText(/Completada|Cancelada|Fallida/).first()).toBeVisible({ timeout: 4 * 60_000 });
});

test("@lab cobertura: borrar el proyecto", async () => {
  await page.goto(base);
  await page.getByRole("button", { name: "Borrar proyecto…" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Borrar el proyecto" });
  await dialog.getByLabel(/Escribe/).fill(PROJECT);
  await dialog.getByRole("button", { name: "Borrar proyecto" }).click();
  await expect(page).toHaveURL(/\/proyectos$/);
  await expect(page.getByText(PROJECT)).toHaveCount(0);
});

test("@lab cobertura: quitar el MFA y salir", async () => {
  test.setTimeout(3 * 60_000);
  await page.goto("/cuenta/mfa");
  await page.getByRole("button", { name: "Generar el código QR" }).click();
  secret = (await page.locator("code").first().textContent())!.trim();
  await page.getByLabel("Código de la app").fill(await freshCode());
  await page.getByRole("button", { name: "Activar el segundo factor" }).click();
  await expect(page).toHaveURL(/\/entrar\?motivo=mfa/);

  await page.getByLabel("Usuario").fill(USER);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByLabel("Código").fill(await freshCode());
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/proyectos$/);

  // disableMfa: corta las sesiones.
  await page.goto("/cuenta");
  const mfa = page.getByRole("region", { name: "Segundo factor (MFA)" });
  await mfa.getByLabel("Contraseña actual").fill(PASSWORD);
  await mfa.getByLabel("Código").fill(await freshCode());
  await mfa.getByRole("button", { name: "Quitar el segundo factor" }).click();
  await expect(page).toHaveURL(/\/entrar\?motivo=seguridad/);

  // logout desde el menú de la cuenta.
  await page.getByLabel("Usuario").fill(USER);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/proyectos$/);
  await page.getByRole("button", { name: `Cuenta de ${USER}` }).click();
  await page.getByRole("menuitem", { name: "Salir" }).click();
  await expect(page).toHaveURL(/\/entrar/);
  expect(problems.filter((p) => !/^4\d\d \/bff\//.test(p))).toEqual([]);
});
