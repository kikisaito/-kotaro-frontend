import { expect, test, type Page } from "@playwright/test";
import * as OTPAuth from "otpauth";
import { axe, watchPage } from "../support";

// Fase 3 contra el stack real (@lab):
//   KOTARO_WEB_URL=https://localhost:9444 npm run test:e2e:lab
// Un usuario nuevo por corrida. Los logins quedan por debajo del límite de 5 por minuto.

const suffix = Math.random().toString(36).slice(2, 9);
const USER = `e2e_${suffix}`;
const EMAIL = `e2e_${suffix}@example.com`;
let password = `frase larga de prueba ${suffix}`;
const NEW_PASSWORD = `otra frase distinta ${suffix}`;
let totpSecret = "";

test.describe.configure({ mode: "serial" });

/** El siguiente código TOTP que la API todavía no vio (no acepta repetidos). */
async function freshCode(lastUsed?: string): Promise<string> {
  const totp = new OTPAuth.TOTP({ secret: OTPAuth.Secret.fromBase32(totpSecret), digits: 6, period: 30 });
  for (;;) {
    const code = totp.generate();
    const left = 30 - (Math.floor(Date.now() / 1000) % 30);
    if (code !== lastUsed && left > 3) return code;
    await new Promise((r) => setTimeout(r, (left + 1) * 1000));
  }
}

async function login(page: Page, pw: string) {
  await page.goto("/entrar");
  await page.getByLabel("Usuario").fill(USER);
  await page.getByLabel("Contraseña").fill(pw);
  await page.getByRole("button", { name: "Entrar" }).click();
}

test("@lab sin sesión, una pantalla protegida lleva al login con la ruta para volver", async ({ page }) => {
  await page.goto("/cuenta");
  await expect(page).toHaveURL(/\/entrar\?volver=%2Fcuenta$/);
});

test("@lab registro → términos → proyectos", async ({ page }) => {
  const problems = watchPage(page);
  await page.goto("/registro");
  expect(await axe(page)).toEqual([]);
  await page.getByLabel("Usuario").fill(USER);
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel(/^Contraseña/).fill(password);
  await expect(page.getByText(/Fortaleza:/)).toBeVisible();
  await page.getByLabel("Repite la contraseña").fill(password);
  await page.getByRole("button", { name: "Crear cuenta" }).click();

  await expect(page).toHaveURL(/\/terminos/);
  await expect(page.getByRole("heading", { name: "Términos de uso responsable" })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  const accept = page.getByRole("button", { name: "Aceptar los términos" });
  await expect(accept).toBeDisabled();
  await page.getByLabel(/Usaré Kotaro solo sobre APIs propias/).check();
  await accept.click();
  await expect(page).toHaveURL(/\/proyectos$/);
  await expect(page.getByRole("heading", { level: 1, name: "Proyectos" })).toBeVisible();
  expect(problems).toEqual([]);
});

test("@lab perfil: «miembro desde», email y la contraseña corta la sesión", async ({ page }) => {
  await login(page, password);
  await expect(page).toHaveURL(/\/proyectos$/);
  await page.goto("/cuenta");
  expect(await axe(page)).toEqual([]);
  await expect(page.getByText("Miembro desde")).toBeVisible();

  await page.getByLabel("Email").fill(`nuevo_${EMAIL}`);
  await page.getByRole("button", { name: "Guardar email" }).click();
  await expect(page.getByText("Email guardado").first()).toBeVisible();

  // Contraseña actual incorrecta: el error va en su campo.
  await page.getByLabel("Contraseña actual").first().fill("no es la contraseña");
  await page.getByLabel("Contraseña nueva", { exact: true }).fill(NEW_PASSWORD);
  await page.getByLabel("Repite la contraseña nueva").fill(NEW_PASSWORD);
  await page.getByRole("button", { name: "Cambiar contraseña" }).click();
  await expect(page.getByText(/La contraseña actual no es correcta/)).toBeVisible();

  await page.getByLabel("Contraseña actual").first().fill(password);
  await page.getByRole("button", { name: "Cambiar contraseña" }).click();
  await expect(page).toHaveURL(/\/entrar\?motivo=password/);
  await expect(page.getByText("Cambiaste tu contraseña")).toBeVisible();
  password = NEW_PASSWORD;
});

test("@lab MFA: QR una vez, activar, volver a entrar con el código", async ({ page }) => {
  test.setTimeout(150_000); // espera códigos TOTP nuevos (hasta 30 s cada uno)
  await login(page, password);
  await expect(page).toHaveURL(/\/proyectos$/);
  await page.goto("/cuenta");
  await page.getByRole("link", { name: "Activar el segundo factor" }).click();
  await page.getByRole("button", { name: "Generar el código QR" }).click();
  await expect(page.getByRole("img", { name: "Código QR para tu app de autenticación" })).toBeVisible();
  totpSecret = (await page.locator("code").first().textContent())!.trim();
  expect(totpSecret).toMatch(/^[A-Z2-7]{16,}$/);
  expect(await axe(page)).toEqual([]);

  const first = await freshCode();
  await page.getByLabel("Código de la app").fill(first);
  await page.getByRole("button", { name: "Activar el segundo factor" }).click();
  await expect(page).toHaveURL(/\/entrar\?motivo=mfa/);

  // El secreto no quedó en ningún sitio al que se pueda volver.
  await page.goBack();
  await expect(page.getByText(totpSecret)).toHaveCount(0);

  await login(page, password);
  const code = page.getByLabel("Código");
  await expect(code).toBeFocused();
  await code.fill(await freshCode(first));
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/proyectos$/);

  // Baja en la misma sesión (el límite real es de 5 logins por minuto).
  await page.goto("/cuenta");
  await expect(page.getByText("Activo", { exact: true })).toBeVisible();
  await page.getByLabel("Contraseña actual").last().fill(password);
  await page.getByRole("button", { name: "Borrar la cuenta…" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Borrar la cuenta" });
  await dialog.getByLabel(/Escribe/).fill(USER);
  await dialog.getByRole("button", { name: "Borrar la cuenta" }).click();
  await expect(page).toHaveURL(/\/adios$/);
  await page.goto("/cuenta");
  await expect(page).toHaveURL(/\/entrar/);
});
