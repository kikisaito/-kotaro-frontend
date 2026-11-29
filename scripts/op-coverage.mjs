#!/usr/bin/env node
// Cobertura de operaciones (fase 12): qué operaciones del contrato llamó de verdad el
// BFF durante las pruebas, leído de su log (una línea JSON por petición).
//
//   docker compose logs --no-log-prefix platform-web | node scripts/op-coverage.mjs
//
// Falla si alguna de las 59 operaciones no aparece con una respuesta 2xx.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";

const doc = parse(readFileSync(resolve(import.meta.dirname, "../src/contract/openapi.yaml"), "utf8"));
const all = Object.values(doc.paths).flatMap((item) =>
  Object.values(item)
    .filter((op) => op && op.operationId)
    .map((op) => op.operationId),
);

const ok = new Map();
const tried = new Set();
for (const line of readFileSync(0, "utf8").split("\n")) {
  const at = line.indexOf('{"time"');
  if (at < 0) continue;
  let e;
  try {
    e = JSON.parse(line.slice(at));
  } catch {
    continue;
  }
  if (e.logger !== "bff" || typeof e.op !== "string") continue;
  tried.add(e.op);
  if (e.status >= 200 && e.status < 300) ok.set(e.op, (ok.get(e.op) ?? 0) + 1);
}

const missing = all.filter((id) => !ok.has(id));
console.log(`Operaciones con respuesta 2xx: ${all.length - missing.length}/${all.length}`);
for (const id of all) {
  const n = ok.get(id);
  console.log(
    `  ${n ? "ok " : tried.has(id) ? "!! " : "-- "}${id}${n ? ` (${n})` : tried.has(id) ? " (solo errores)" : ""}`,
  );
}
if (missing.length) {
  console.error(`FALTAN ${missing.length}: ${missing.join(", ")}`);
  process.exit(1);
}
