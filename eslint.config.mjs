import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

// Reglas de seguridad del plan (§5): nada de HTML crudo, ni almacenamiento del
// navegador (ningún token vive en el cliente), ni eval.
const forbidden = {
  "react/no-danger": "error",
  "no-eval": "error",
  "no-implied-eval": "error",
  "no-new-func": "error",
  "no-restricted-globals": [
    "error",
    { name: "localStorage", message: "Ningún dato de sesión en el navegador (ADR-003)." },
    { name: "sessionStorage", message: "Ningún dato de sesión en el navegador (ADR-003)." },
  ],
  "no-restricted-properties": [
    "error",
    {
      object: "window",
      property: "localStorage",
      message: "Ningún dato de sesión en el navegador (ADR-003).",
    },
    {
      object: "window",
      property: "sessionStorage",
      message: "Ningún dato de sesión en el navegador (ADR-003).",
    },
  ],
  "no-restricted-syntax": [
    "error",
    {
      selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
      message: "Prohibido: los datos de la API son no confiables (plan §5).",
    },
  ],
};

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  { rules: forbidden },
  globalIgnores([".next/**", "out/**", "build/**", "coverage/**", "next-env.d.ts"]),
]);
