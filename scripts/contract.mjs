#!/usr/bin/env node
// Contrato de la API (ADR-001 y ADR-004).
//
//   node scripts/contract.mjs sync <ruta-o-url>   copia el contrato y actualiza su sha256
//   node scripts/contract.mjs gen                 genera los tipos y la lista blanca
//   node scripts/contract.mjs check               falla si lo generado no coincide con el YAML fijado
//
// Genera:
//   src/contract/schema.gen.d.ts     tipos (openapi-typescript)
//   src/contract/operations.gen.ts   operationId → método, ruta, parámetros, cuerpo y respuesta

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";
import openapiTS, { astToString } from "openapi-typescript";
import * as prettier from "prettier";

const ROOT = resolve(import.meta.dirname, "..");
const YAML_PATH = resolve(ROOT, "src/contract/openapi.yaml");
const SHA_PATH = resolve(ROOT, "src/contract/openapi.sha256");
const TYPES_PATH = resolve(ROOT, "src/contract/schema.gen.d.ts");
const OPS_PATH = resolve(ROOT, "src/contract/operations.gen.ts");

// Las usa solo el BFF (sesión): nunca se reenvían tal cual desde el navegador.
const BFF_ONLY = new Set(["login", "refreshTokens", "logout"]);
// Cortan todas las sesiones de la cuenta al terminar bien (backend, docs/plataforma/api.md).
const ENDS_SESSION = new Set(["changePassword", "activateMfa", "disableMfa", "deleteAccount"]);
// Devuelven el User: el BFF actualiza el de la sesión.
const RETURNS_USER = new Set(["getMe", "updateMe", "acceptTerms"]);
// Cuerpos grandes (igual que el gateway y la API): 5 MB del contrato + margen.
const BODY_LIMITS = { importContract: 6 * 1024 * 1024 };
const DEFAULT_BODY_LIMIT = 16 * 1024;

const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

function responseKind(op) {
  const ok = Object.entries(op.responses).filter(([code]) => code.startsWith("2"));
  const types = new Set(ok.flatMap(([, r]) => Object.keys(r.content ?? {})));
  if (types.size === 0) return "empty";
  if (types.has("text/event-stream")) return "sse";
  if (types.size === 1 && types.has("application/json")) return "json";
  // Varios formatos (reporte json/html/xlsx) o uno binario: se releva como stream.
  return "stream";
}

function paramKind(schema, name) {
  if (schema?.type === "string" && schema.format === "uuid") return "uuid";
  if (schema?.type === "integer") return "integer";
  throw new Error(`parámetro de ruta ${name} con un esquema no previsto: ${JSON.stringify(schema)}`);
}

export function buildOperations(doc) {
  const ops = [];
  for (const [path, item] of Object.entries(doc.paths)) {
    for (const [method, op] of Object.entries(item)) {
      if (!op || typeof op !== "object" || !op.operationId) continue;
      const params = [...(item.parameters ?? []), ...(op.parameters ?? [])];
      const pathParams = params.filter((p) => p.in === "path");
      const query = params.filter((p) => p.in === "query").map((p) => p.name);
      const names = [...path.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]);
      for (const n of names) {
        if (!pathParams.some((p) => p.name === n))
          throw new Error(`${op.operationId}: falta el parámetro ${n}`);
      }
      const security = op.security ?? doc.security ?? [];
      ops.push({
        id: op.operationId,
        method: method.toUpperCase(),
        path,
        params: names.map((n) => ({
          name: n,
          kind: paramKind(pathParams.find((p) => p.name === n).schema, n),
        })),
        query,
        auth: security.length > 0,
        bodyTypes: op.requestBody ? Object.keys(op.requestBody.content) : [],
        bodyRequired: op.requestBody?.required === true,
        bodyLimit: BODY_LIMITS[op.operationId] ?? DEFAULT_BODY_LIMIT,
        response: responseKind(op),
        bffOnly: BFF_ONLY.has(op.operationId),
        endsSession: ENDS_SESSION.has(op.operationId),
        returnsUser: RETURNS_USER.has(op.operationId),
      });
    }
  }
  const ids = ops.map((o) => o.id);
  if (new Set(ids).size !== ids.length) throw new Error("operationId repetido en el contrato");
  for (const set of [BFF_ONLY, ENDS_SESSION, RETURNS_USER, new Set(Object.keys(BODY_LIMITS))]) {
    for (const id of set) if (!ids.includes(id)) throw new Error(`${id} ya no está en el contrato`);
  }
  return ops;
}

function renderOperations(ops, sha) {
  return `// GENERADO por scripts/contract.mjs a partir de src/contract/openapi.yaml. No editar a mano.
// sha256 del contrato: ${sha}
import type { OperationSpec } from "./types";

export const CONTRACT_SHA256 = "${sha}";

export const OPERATIONS: readonly OperationSpec[] = ${JSON.stringify(ops, null, 2)} as const;
`;
}

async function generate() {
  const raw = readFileSync(YAML_PATH);
  const doc = parse(raw.toString("utf8"));
  const sha = sha256(raw);
  const ops = buildOperations(doc);
  // defaultNonNullable: false — un campo con «default» en el contrato (Pydantic pone null) es opcional al enviar.
  const ast = await openapiTS(doc, { alphabetize: false, exportType: true, defaultNonNullable: false });
  const types = `// GENERADO por scripts/contract.mjs (openapi-typescript). No editar a mano.\n// sha256 del contrato: ${sha}\n${astToString(ast)}`;
  // Formateado como el resto del repo: así «check» compara lo mismo que hay en disco.
  const fmt = async (src, file) =>
    prettier.format(src, { ...(await prettier.resolveConfig(file)), filepath: file });
  return {
    sha,
    ops,
    types: await fmt(types, TYPES_PATH),
    opsSrc: await fmt(renderOperations(ops, sha), OPS_PATH),
  };
}

const [, , cmd, arg] = process.argv;

if (cmd === "sync") {
  if (!arg) throw new Error("uso: contract.mjs sync <ruta-o-url>");
  const buf = /^https?:\/\//.test(arg)
    ? Buffer.from(await (await fetch(arg)).arrayBuffer())
    : readFileSync(resolve(process.cwd(), arg));
  parse(buf.toString("utf8")); // que sea YAML válido antes de fijarlo
  writeFileSync(YAML_PATH, buf);
  writeFileSync(SHA_PATH, `${sha256(buf)}\n`);
  console.log(`contrato fijado: ${sha256(buf)}`);
} else if (cmd === "gen") {
  const { sha, ops, types, opsSrc } = await generate();
  writeFileSync(SHA_PATH, `${sha}\n`);
  writeFileSync(TYPES_PATH, types);
  writeFileSync(OPS_PATH, opsSrc);
  console.log(`${ops.length} operaciones generadas (contrato ${sha.slice(0, 12)})`);
} else if (cmd === "check") {
  const { sha, types, opsSrc } = await generate();
  const pinned = existsSync(SHA_PATH) ? readFileSync(SHA_PATH, "utf8").trim() : "";
  const problems = [];
  if (pinned !== sha) problems.push(`openapi.sha256 (${pinned}) no es el del YAML (${sha})`);
  if (!existsSync(TYPES_PATH) || readFileSync(TYPES_PATH, "utf8") !== types)
    problems.push("schema.gen.d.ts desactualizado");
  if (!existsSync(OPS_PATH) || readFileSync(OPS_PATH, "utf8") !== opsSrc)
    problems.push("operations.gen.ts desactualizado");
  if (problems.length) {
    console.error(
      `El contrato y lo generado no coinciden:\n- ${problems.join("\n- ")}\nCorre: npm run contract:gen`,
    );
    process.exit(1);
  }
  console.log(`contrato y tipos al día (${sha.slice(0, 12)})`);
} else {
  console.error("uso: contract.mjs sync <ruta-o-url> | gen | check");
  process.exit(2);
}
