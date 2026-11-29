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
  problems = watchPage(page);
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

  // VAmPI declara mal su seguridad (para eso está): el detalle de un libro es «solo
  // el dueño». Como en la validación del backend: campo del dueño «username» y el
  // parámetro book_title como recurso de tipo «books».
  await page.getByLabel("Mostrar").selectOption("all");
  await page.getByRole("button", { name: "Editar GET /books/v1/{book_title}" }).click();
  const editor = page.getByRole("dialog", { name: "Política de la operación" });
  await editor.getByLabel(/^Solo el dueño/).check();
  await editor.getByLabel(/Campo del dueño/).fill("username");
  await editor.getByRole("button", { name: "Añadir parámetro" }).click();
  await editor.getByLabel("Parámetro").fill("book_title");
  await editor.getByLabel("Tipo de recurso").fill("books");
  expect(await axe(page)).toEqual([]);
  await editor.getByRole("button", { name: "Confirmar la política" }).click();
  await expect(editor).toBeHidden();
  const row = page.getByRole("row", { name: /GET \/books\/v1\/\{book_title\}/ });
  await expect(row).toContainText("Solo el dueño");
  await expect(row).toContainText("username");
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
    await page.getByLabel("Tipo").fill("books");
    await page.getByLabel("Valor").fill(title);
    await page.getByRole("button", { name: "Añadir recurso" }).click();
    await expect(page.getByRole("table")).toContainText(title);
  }
  expect(await axe(page)).toEqual([]);
  // Los 4xx de /bff son errores de negocio esperados en este recorrido (p. ej. nothing_to_discover).
  expect(problems.filter((p) => !/^4\d\d \/bff\//.test(p))).toEqual([]);
});

test("@lab fase 7: una ejecución seguida hasta el final", async () => {
  test.setTimeout(8 * 60_000);
  await page.goto(`${projectUrl}/ejecuciones/nueva`);
  expect(await axe(page)).toEqual([]);
  // Configuración, autenticación y BOLA (los de por defecto) a 20 peticiones por segundo.
  await page.getByLabel("Peticiones por segundo").fill("20");
  await page.getByRole("button", { name: "Lanzar la ejecución" }).click();
  await expect(page).toHaveURL(/\/ejecuciones\/\d+$/);
  await expect(page.getByText("Completada").first()).toBeVisible({ timeout: 7 * 60_000 });
  await expect(page.getByRole("link", { name: "Ver los hallazgos" })).toBeVisible();
  // Al terminar, el recorrido se actualiza solo.
  const rail = page.getByRole("navigation", { name: `Pasos del proyecto ${PROJECT}` });
  await expect(rail.getByRole("link", { name: /Ejecutar/ })).toContainText("Hecho");
});

test("@lab fase 7: tres pestañas siguiendo la misma ejecución, la tercera sondea; cancelar", async () => {
  test.setTimeout(3 * 60_000);
  await page.goto(`${projectUrl}/ejecuciones/nueva`);
  await page.getByLabel("Peticiones por segundo").fill("0.5");
  await page.getByRole("button", { name: "Lanzar la ejecución" }).click();
  await expect(page).toHaveURL(/\/ejecuciones\/\d+$/);
  const runUrl = page.url();
  await expect(page.getByText("En vivo")).toBeVisible({ timeout: 15_000 });

  // Como mucho 2 streams por usuario: la segunda pestaña también va en vivo y la
  // tercera recibe 429 too_many_streams y pasa a sondear, sin mostrar un error.
  const second = await page.context().newPage();
  await second.goto(runUrl);
  await expect(second.getByText("En vivo")).toBeVisible({ timeout: 15_000 });
  const third = await page.context().newPage();
  await third.goto(runUrl);
  await expect(third.getByText("Actualizando cada pocos segundos")).toBeVisible({ timeout: 15_000 });
  // Sin errores visibles (el role=alert vacío es el anunciador de rutas de Next).
  await expect(third.getByRole("alert").filter({ hasText: /\S/ })).toHaveCount(0);

  await page.getByRole("button", { name: "Cancelar la ejecución" }).click();
  for (const p of [page, second, third]) {
    await expect(p.getByText("Cancelada").first()).toBeVisible({ timeout: 60_000 });
  }
  await expect(page.getByText("La cancelaste.")).toBeVisible();
  await second.close();
  await third.close();
});

test("@lab fase 8: hallazgos de VAmPI agrupados, aceptar y revertir", async () => {
  await page.goto(`${projectUrl}/hallazgos`);
  await expect(page.getByText(/\d+ hallazgos · mostrando/)).toBeVisible();
  expect(await axe(page)).toEqual([]);
  // Agrupados por tipo: el de BOLA aparece como su propio grupo.
  await expect(page.getByRole("region", { name: "object_access.foreign_resource_read" })).toBeVisible();

  // Filtros en la URL.
  await page.getByRole("button", { name: "Alta", exact: true }).click();
  await expect(page).toHaveURL(/severity=high/);

  await page
    .getByRole("region", { name: "object_access.foreign_resource_read" })
    .getByRole("link")
    .first()
    .click();
  await expect(page.getByRole("heading", { name: "Qué hacer" })).toBeVisible();
  expect(await axe(page)).toEqual([]);

  await page.getByRole("button", { name: "Aceptar…" }).click();
  const dialog = page.getByRole("dialog", { name: "Aceptar el hallazgo" });
  await dialog.getByLabel("Falso positivo").check();
  await dialog.getByLabel("Justificación").fill("Es un libro público en esta prueba de laboratorio.");
  await dialog.getByRole("button", { name: "Aceptar el hallazgo" }).click();
  await expect(page.getByText("Marcado como falso positivo").first()).toBeVisible();

  await page.getByRole("button", { name: "Revertir la aceptación…" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Revertir" }).click();
  await expect(page.getByText("Persistente").first()).toBeVisible();
});

test("@lab fase 8: la matriz y la exportación a Excel", async () => {
  await page.goto(`${projectUrl}/ejecuciones`);
  const first = page.getByRole("table", { name: "Ejecuciones del proyecto" }).getByRole("link").last();
  await first.click();
  await page.getByRole("link", { name: "Ver la matriz" }).click();
  await expect(page.getByRole("heading", { name: /Matriz de la ejecución/ })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.getByLabel("Veredicto").selectOption("fail");
  await page
    .getByRole("region", { name: "Matriz identidad por operación" })
    .getByRole("button")
    .first()
    .click();
  await expect(page.getByRole("dialog", { name: "Detalle de la celda" })).toContainText("Falla");
  await page.getByRole("dialog").getByRole("button", { name: "Cerrar" }).click();

  await page.goto(`${projectUrl}/hallazgos`);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar a Excel" }).click();
  expect((await download).suggestedFilename()).toMatch(/\.xlsx$/);
});

test("@lab fase 9: reporte, HTML aparte con su CSP y paquete íntegro", async () => {
  await page.goto(`${projectUrl}/ejecuciones`);
  await page.getByRole("table", { name: "Ejecuciones del proyecto" }).getByRole("link").last().click();
  await page.getByRole("link", { name: "Reporte" }).click();
  await expect(page.getByRole("heading", { name: /Reporte de la ejecución/ })).toBeVisible();
  expect(await axe(page)).toEqual([]);

  // El HTML imprimible se abre en otra pestaña, con la CSP de la API: sin scripts.
  const [html] = await Promise.all([
    page.context().waitForEvent("page"),
    page.getByRole("link", { name: "Versión imprimible" }).click(),
  ]);
  const res = await html.waitForLoadState().then(() => html.request.get(html.url()));
  expect(res.headers()["content-security-policy"]).toMatch(/default-src 'none'/);
  expect(await html.locator("script").count()).toBe(0);
  await html.close();

  await page.getByRole("link", { name: "Paquete de protección" }).click();
  const zip = page.waitForEvent("download");
  await page.getByRole("button", { name: "Generar y descargar" }).click();
  expect((await zip).suggestedFilename()).toMatch(/\.zip$/);
  await expect(page.getByText("Descargado e íntegro")).toBeVisible();
  await expect(page.getByRole("table", { name: "Paquetes de protección generados" })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  expect(problems.filter((p) => !/^4\d\d \/bff\//.test(p))).toEqual([]);
});
