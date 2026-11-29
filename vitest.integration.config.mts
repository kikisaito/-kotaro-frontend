import { defineConfig } from "vitest/config";

// Pruebas de integración contra el stack real (no corren con `npm test`).
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/integration/**/*.int.test.ts"],
    sequence: { concurrent: false },
    fileParallelism: false,
    testTimeout: 30_000,
  },
});
