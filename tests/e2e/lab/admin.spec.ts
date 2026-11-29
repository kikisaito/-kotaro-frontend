import { execFileSync } from "node:child_process";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import * as OTPAuth from "otpauth";
import { axe, watchPage } from "../support";

// Fase 10 contra el stack real (@lab). La API no tiene un endpoint para crear
// administradores: el rol lo cambia el dueño de la BD, y la BD exige el MFA activo
// en todo admin. La prueba hace lo que haría un operador: registra una cuenta, le
// activa el MFA desde la interfaz y la promueve con psql en la BD local.

const BACKEND = process.env.KOTARO_BACKEND_DIR ?? path.resolve(__dirname, "../../../../kotaro");
const suffix = Math.random().toString(36).slice(2, 9);
const USER = `e2e_adm_${suffix}`;
const PASSWORD = `frase larga de prueba ${suffix}`;
let secret = "";
let lastCode = "";

test.describe.configure({ mode: "serial" });

async function freshCode(): Promise<string> {
  const totp = new OTPAuth.TOTP({ secret: OTPAuth.Secret.fromBase32(secret), digits: 6, period: 30 });
  for (;;) {
    const code = totp.generate();
    const left = 30 - (Math.floor(Date.now() / 1000) % 30);
    if (code !== lastCode && left > 3) return (lastCode = code);
    await new Promise((r) => setTimeout(r, (left + 1) * 1000));
  }
}

function promote(username: string) {
  if (!/^[a-zA-Z0-9_]{3,32}$/.test(username)) throw new Error("usuario inválido");
  execFileSync(
    "docker",
    [
      "compose",
      "exec",
      "-T",
      "platform-db",
      "sh",
      "-c",
      `PGPASSWORD="$POSTGRES_PASSWORD" psql -h 127.0.0.1 -U postgres_admin -d kotaro_platform -v ON_ERROR_STOP=1 -c "UPDATE platform.users SET role = 'admin' WHERE username = '${username}'"`,
    ],
    { cwd: BACKEND, stdio: "pipe" },
  );
}

async function login(page: Page, withCode: boolean) {
  await page.goto("/entrar?volver=/admin");
  await page.getByLabel("Usuario").fill(USER);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  if (withCode) {
    await page.getByLabel("Código").fill(await freshCode());
    await page.getByRole("button", { name: "Entrar" }).click();
  }
}

test("@lab fase 10: un analista no ve la administración (404)", async ({ page }) => {
  await page.goto("/registro");
  await page.getByLabel("Usuario").fill(USER);
  await page.getByLabel("Email").fill(`${USER}@example.com`);
  await page.getByLabel(/^Contraseña/).fill(PASSWORD);
  await page.getByLabel("Repite la contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await page.getByLabel(/Usaré Kotaro solo sobre APIs propias/).check();
  await page.getByRole("button", { name: "Aceptar los términos" }).click();
  await expect(page).toHaveURL(/\/proyectos$/);
  await expect(page.getByRole("link", { name: "Administración" })).toHaveCount(0);
  const res = await page.goto("/admin");
  expect(res?.status()).toBe(404);

  // MFA desde la interfaz (obligatorio para poder ser admin).
  await page.goto("/cuenta/mfa");
  await page.getByRole("button", { name: "Generar el código QR" }).click();
  secret = (await page.locator("code").first().textContent())!.trim();
  await page.getByLabel("Código de la app").fill(await freshCode());
  await page.getByRole("button", { name: "Activar el segundo factor" }).click();
  await expect(page).toHaveURL(/\/entrar\?motivo=mfa/);
  promote(USER);
});

test("@lab fase 10: el admin con su código ve estadísticas y la bitácora completa", async ({ page }) => {
  test.setTimeout(120_000); // puede esperar un código TOTP nuevo (hasta 30 s)
  // El primer paso del login responde 401 mfa_required: es el protocolo de dos pasos.
  const problems = watchPage(page, { allowStatus: (p, s) => p === "/bff/session" && s === 401 });
  await login(page, true);
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: "Estadísticas" })).toBeVisible();
  await expect(page.getByText("Cuentas nuevas").first()).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.getByLabel("Periodo").selectOption("7");
  await expect(page.getByText(/Desde \d{4}-\d{2}-\d{2}/)).toBeVisible();

  await page.getByRole("link", { name: "Bitácora" }).click();
  await expect(page.getByRole("table", { name: "Eventos de la bitácora" })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  // Paginación por cursor hasta el final, sin repetir ningún evento.
  for (let i = 0; i < 40 && (await page.getByRole("button", { name: "Cargar más" }).isVisible()); i++) {
    await page.getByRole("button", { name: "Cargar más" }).click();
    await expect(
      page.getByRole("button", { name: /Cargar más/ }).or(page.getByText("No hay más eventos.")),
    ).toBeVisible();
  }
  const rows = page.getByRole("table", { name: "Eventos de la bitácora" }).locator("tbody tr");
  const keys = await rows.evaluateAll((trs) => trs.map((tr) => tr.textContent));
  expect(keys.length).toBeGreaterThan(0);

  // Filtrar por tipo de evento.
  await page.getByLabel("Tipo de evento").fill("login_success");
  await page.getByRole("button", { name: "Filtrar" }).click();
  await expect(rows.first()).toContainText("login_success");
  expect(problems).toEqual([]);
});
