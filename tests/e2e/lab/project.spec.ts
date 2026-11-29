import { expect, test, type Browser, type Page } from "@playwright/test";
import path from "node:path";
import { axe, watchPage } from "../support";

// Fases 4 a 6 contra el laboratorio (@lab), con la plataforma en modo laboratorio y
// VAmPI en marcha:
//   docker compose -f vulnerable/docker-compose.yml up -d
//   docker compose -f docker-compose.yml -f docker-compose.lab.yml --profile web up -d --wait
//   KOTARO_WEB_URL=https://localhost:9444 npm run test:e2e:lab

const VAMPI_DIRECT = process.env.VAMPI_URL ?? "http://localhost:5000";
const VAMPI_SPEC =
  process.env.VAMPI_SPEC ?? path.resolve(__dirname, "../../../../kotaro/docs/openapi-vampi.yml");
const suffix = Math.random().toString(36).slice(2, 9);
const USER = `e2e_p_${suffix}`;
const PASSWORD = `frase larga de prueba ${suffix}`;
const PROJECT = `VAmPI e2e ${suffix}`;

test.describe.configure({ mode: "serial" });

let page: Page;
let projectUrl = "";
let problems: string[] = [];

async function signUp(browser: Browser) {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, baseURL: process.env.KOTARO_WEB_URL });
  page = await context.newPage();
  // Temporal hasta las fases 7 y 8: el recorrido enlaza a pantallas que aún no existen.
  problems = watchPage(page, {
    allowStatus: (p, s) => s === 404 && /\/(ejecuciones|hallazgos)$/.test(p),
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
}

test.beforeAll(async ({ browser, request }) => {
  // VAmPI recrea su BD con sus usuarios de ejemplo (name1, name2, admin).
  expect((await request.get(`${VAMPI_DIRECT}/createdb`)).ok()).toBe(true);
  await signUp(browser);
});

test.afterAll(async () => {
  await page.context().close();
});

test("@lab fase 4: una URL privada se rechaza con su motivo", async () => {
  await page.goto("/proyectos/nuevo");
  await page.getByLabel("Nombre").fill("No permitido");
  await page.getByLabel("URL base de la API").fill("http://10.0.0.5/api");
  await page.getByRole("button", { name: "Crear proyecto" }).click();
  await expect(page.getByText(/dirección privada/)).toBeVisible();
});

test("@lab fase 4: proyecto de laboratorio, verificado desde la interfaz", async () => {
  await page.getByLabel("Nombre").fill(PROJECT);
  await page.getByLabel("URL base de la API").fill("http://vampi-vulnerable:5000");
  await page.getByRole("button", { name: "Crear proyecto" }).click();
  await expect(page).toHaveURL(/\/proyectos\/[0-9a-f-]{36}\/verificacion$/);
  projectUrl = page.url().replace(/\/verificacion$/, "");
  expect(await axe(page)).toEqual([]);

  await page.getByRole("tab", { name: "Laboratorio" }).click();
  await page.getByRole("button", { name: "Verificar el laboratorio" }).click();
  await expect(page.getByText("Propiedad verificada").first()).toBeVisible();
  const rail = page.getByRole("navigation", { name: `Pasos del proyecto ${PROJECT}` });
  await expect(rail.getByRole("link", { name: /Verificar/ })).toContainText("Hecho");
});

test("@lab fase 5: el contrato de VAmPI, por archivo", async () => {
  await page.goto(`${projectUrl}/contrato`);
  await page.getByLabel("Archivo OpenAPI").setInputFiles(VAMPI_SPEC);
  await page.getByRole("button", { name: "Importar el archivo" }).click();
  await expect(page.getByText(/Versión 1: .* 14 operaciones/)).toBeVisible();
  await expect(page.getByRole("table", { name: "Versiones del contrato" })).toContainText("#1");
  expect(await axe(page)).toEqual([]);
});

test("@lab fase 5: un YAML con anclas se rechaza explicando por qué", async () => {
  await page.getByRole("tab", { name: "Pegar" }).click();
  await page
    .getByLabel("Contenido del contrato")
    .fill("openapi: 3.0.0\ninfo: &i {title: x, version: '1'}\nx: *i\npaths: {}\n");
  await page.getByRole("button", { name: "Importar el texto" }).click();
  await expect(page.getByText(/anclas y alias de YAML/)).toBeVisible();
});

test("@lab fase 5: las 14 operaciones confirmadas desde la interfaz", async () => {
  await page.goto(`${projectUrl}/politica`);
  await expect(page.getByText(/de 14 operaciones confirmadas/)).toBeVisible();
  await page.getByLabel("Seleccionar todas las que se muestran").check();
  await page.getByRole("button", { name: "Confirmar la sugerida" }).click();
  await expect(page.getByText(/operaciones actualizadas/).first()).toBeVisible();

  // Las que sugieren propiedad necesitan el campo del dueño: «solo el dueño» con «user».
  await page.getByLabel("Mostrar").selectOption("pending");
  if (await page.getByLabel("Seleccionar todas las que se muestran").isVisible()) {
    await page.getByLabel("Seleccionar todas las que se muestran").check();
    await page.getByLabel("Plantilla").selectOption("owner_only");
    await page.getByLabel("Campo del dueño").fill("user");
    await page.getByRole("button", { name: "Aplicar a las seleccionadas" }).click();
    await expect(page.getByText(/operaciones actualizadas/).last()).toBeVisible();
  }
  await expect(page.getByText("14 de 14 operaciones confirmadas")).toBeVisible();
  expect(await axe(page)).toEqual([]);
});

test("@lab fase 6: dos identidades con login automático y una admin", async () => {
  await page.goto(`${projectUrl}/identidades`);
  for (const [name, user, pw, role] of [
    ["Usuario 1", "name1", "pass1", "user"],
    ["Usuario 2", "name2", "pass2", "user"],
    ["Admin", "admin", "pass1", "admin"],
  ] as const) {
    await page.getByRole("button", { name: "Nueva identidad" }).click();
    const dialog = page.getByRole("dialog", { name: "Nueva identidad" });
    await dialog.getByLabel("Nombre").fill(name);
    await dialog.getByLabel("Rol en tu API").selectOption(role);
    await dialog.getByLabel("Operación de login").selectOption({ label: "POST /users/v1/login" });
    await dialog.getByLabel("Usuario de prueba").fill(user);
    await dialog.getByLabel("Contraseña de prueba").fill(pw);
    await dialog.getByRole("button", { name: "Crear identidad" }).click();
    await expect(dialog).toBeHidden();
  }
  const table = page.getByRole("table", { name: "Identidades del proyecto" });
  await expect(table.getByRole("row")).toHaveCount(5); // cabecera + anónima + 3

  // La credencial no vuelve: ni la contraseña en la página ni en el formulario de edición.
  await expect(page.getByText("pass1")).toHaveCount(0);
  await table
    .getByRole("row", { name: /Usuario 1/ })
    .getByRole("button", { name: "Editar" })
    .click();
  const edit = page.getByRole("dialog", { name: "Editar Usuario 1" });
  await expect(edit.getByLabel("Contraseña de prueba")).toHaveValue("");
  await edit.getByRole("button", { name: "Cerrar" }).click();

  // Probar la credencial contra VAmPI.
  await table
    .getByRole("row", { name: /Usuario 1/ })
    .getByRole("button", { name: "Probar" })
    .click();
  await expect(table.getByRole("row", { name: /Usuario 1/ })).toContainText(/Funciona|respondió/);
  expect(await axe(page)).toEqual([]);
});

test("@lab fase 6: descubrir recursos (con los ambiguos aparte)", async () => {
  await page.getByRole("button", { name: "Descubrir recursos" }).click();
  // Con VAmPI la API responde nothing_to_discover (su contrato no marca parámetros de recurso
  // en los listados): la interfaz debe explicarlo. Con otro contrato, el resultado.
  await expect(
    page.getByText(/recursos asignados con \d+ peticiones|No hay listados en el contrato para descubrir/),
  ).toBeVisible({ timeout: 30_000 });
  // VAmPI lista los libros de todos a cualquiera: lo que ven varios queda para revisar.
  const ambiguous = page.getByText(/recursos que ven varias identidades/);
  if (await ambiguous.isVisible()) {
    await expect(page.getByRole("button", { name: "Asignar" }).first()).toBeDisabled();
  }
  const rail = page.getByRole("navigation", { name: `Pasos del proyecto ${PROJECT}` });
  await expect(rail.getByRole("link", { name: /Identidades/ })).toContainText("Hecho");
});

test("@lab fase 6: recursos a mano para BOLA", async ({ request }) => {
  const books = (await (await request.get(`${VAMPI_DIRECT}/books/v1`)).json()) as {
    Books: { user: string; book_title: string }[];
  };
  for (const [name, user] of [
    ["Usuario 1", "name1"],
    ["Usuario 2", "name2"],
  ] as const) {
    await page.goto(`${projectUrl}/identidades`);
    await page
      .getByRole("table", { name: "Identidades del proyecto" })
      .getByRole("row", { name: new RegExp(name) })
      .getByRole("link", { name: /recursos/ })
      .click();
    const title = books.Books.find((b) => b.user === user)!.book_title;
    await page.getByLabel("Tipo").fill("book");
    await page.getByLabel("Valor").fill(title);
    await page.getByRole("button", { name: "Añadir recurso" }).click();
    await expect(page.getByRole("table")).toContainText(title);
  }
  expect(await axe(page)).toEqual([]);
  // Los 4xx de /bff son errores de negocio esperados en este recorrido (p. ej. nothing_to_discover).
  expect(problems.filter((p) => !/^4\d\d \/bff\//.test(p))).toEqual([]);
});
