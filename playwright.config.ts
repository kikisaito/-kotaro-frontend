import { randomBytes } from "node:crypto";
import { defineConfig, devices } from "@playwright/test";

// Pruebas en el navegador (ADR-006).
//   npm run build && npm run test:e2e              catálogo y accesibilidad (sin backend)
//   KOTARO_WEB_URL=https://localhost:9444 npm run test:e2e:lab   contra el stack real (fase 3 en adelante)

const external = process.env.KOTARO_WEB_URL;
const PORT = 3999;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: external ?? `http://localhost:${PORT}`,
    ignoreHTTPSErrors: !!external, // el certificado de desarrollo es autofirmado
    trace: "retain-on-failure",
    locale: "es-MX",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: external
    ? undefined
    : {
        command: "bash scripts/serve-build.sh",
        url: `http://localhost:${PORT}/catalogo`,
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
        env: {
          PORT: String(PORT),
          KOTARO_CATALOG: "1",
          KOTARO_API_URL: "http://127.0.0.1:1",
          // En producción el BFF no arranca sin él (ADR-003).
          SESSION_SECRET: randomBytes(36).toString("base64url"),
        },
      },
});
