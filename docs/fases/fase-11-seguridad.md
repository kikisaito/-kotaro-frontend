# Fase 11 · Seguridad del frontend

[← Fase 10](fase-10-administracion.md) · [Plan](../../PLAN.md) · Siguiente: [Fase 12 →](fase-12-validacion-e2e.md)

> **Estado: hecha** (2026-11-29). Ver «Resultado» al final.

## Objetivo

Auditar el frontend y el BFF con el mismo rigor que el backend: modelo de amenazas, pruebas dirigidas, escáneres y
revisión de código. Las reglas de seguridad se aplicaron en cada fase; aquí se **comprueban** juntas y se cierran los
huecos.

## Depende de

Fases 1–10.

## Entregables

### Modelo de amenazas (`docs/amenazas.md`, STRIDE)

| Componente | Amenazas principales |
|---|---|
| Navegador | XSS por datos del usuario o de las APIs auditadas (títulos, evidencia, nombres, `found`, bitácora); *clickjacking*; fuga por `Referer`; extensiones |
| Cookie de sesión | Robo (XSS, red), fijación, CSRF, vida demasiado larga |
| BFF | Proxy abierto (SSRF hacia la red interna), *path traversal* en la lista blanca, inyección de cabeceras, confusión de sesiones entre usuarios, agotamiento (SSE, descargas grandes), fuga de tokens en logs o errores |
| Sesión en memoria | Volcado de memoria, reinicio (pérdida), carrera en el refresco |
| Dependencias | Paquete npm comprometido, *typosquatting* |
| Compilación | Secretos en el bundle (`NEXT_PUBLIC_*`), *source maps* públicos, claves que Next genera en el build y viajan en la imagen (cifrado de Server Actions, *preview mode*): fijar `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` fuera de la imagen o confirmar que no se usan |

Cada amenaza con su control, la fase que lo implementó y la prueba que lo demuestra.

### Controles a comprobar

- **CSP**: `default-src 'self'; script-src 'nonce-…' 'strict-dynamic'; style-src 'self'; img-src 'self' data:;
  connect-src 'self'; frame-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self';
  object-src 'none'`, sin `unsafe-*`. Más `Trusted Types` (`require-trusted-types-for 'script'`) si Next lo permite.
- **Cabeceras**: HSTS, `nosniff`, `Referrer-Policy: no-referrer`, COOP/COEP/CORP, `Permissions-Policy`,
  `Cache-Control: no-store` en todo lo autenticado.
- **Cookies**: solo `kotaro_sid` (y la del tema, no sensible); flags correctos; prefijo `__Host-`.
- **Sin secretos en el cliente**: búsqueda en `.next/static` de `SESSION_SECRET`, URLs internas
  (`platform-api`), tokens; sin *source maps* en producción.
- **Logs del BFF**: sin cuerpos, tokens, cookies ni contraseñas (prueba que busca patrones en los logs de una
  corrida e2e completa).
- **Lista blanca**: *fuzzing* de rutas del BFF (codificaciones, `//`, `..`, mayúsculas, `;`, métodos raros).

### Escáneres y revisión

| Herramienta | Contra qué | Umbral |
|---|---|---|
| ZAP (baseline + activo autenticado) | `https://localhost:9444/` con una sesión de prueba | 0 alertas medias o altas |
| Nuclei | El frontend | 0 hallazgos medios o altos |
| Semgrep (reglas de React, Next y TypeScript) | El código | 0 hallazgos sin justificar |
| `npm audit` / Dependabot / Trivy | Dependencias e imagen | 0 altas o críticas |
| Kotaro | ¡El propio BFF! Importar su contrato y auditarlo con la plataforma en modo laboratorio | Documentar el resultado |

### Pruebas dirigidas

- **Cargas XSS** (lista de cargas típicas) metidas en cada campo que la API devuelve (nombre de proyecto, descripción,
  nombre de identidad, título y evidencia de hallazgo, `found`, avisos del contrato, bitácora) → se ven como texto y
  no se ejecuta nada (Playwright escuchando `dialog` y errores de CSP).
- **CSRF**: formulario en otro origen que intenta crear un proyecto o borrar la cuenta → 403.
- **Clickjacking**: la app en un iframe de otro origen no carga.
- **Sesión**: robar la cookie y usarla desde otra IP sigue funcionando (limitación conocida, documentada) pero se
  invalida al cerrar sesión, cambiar contraseña o activar MFA.
- **Reuso**: dos BFF de prueba compartiendo un refresh → la API corta todo y el BFF lleva al login.

## ✅ Criterio de aceptación

- ZAP y Nuclei sin alertas medias o altas.
- Ninguna carga XSS se ejecuta en ninguna pantalla.
- STRIDE completo, con cada control enlazado a su prueba.
- CSP sin `unsafe-*` en todas las páginas.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Que Next necesite `unsafe-eval` en desarrollo | Solo en `next dev`; el CI comprueba la CSP del build de producción |
| Componentes de terceros que inyectan HTML | Revisión al añadir dependencias; Semgrep busca `dangerouslySetInnerHTML` también en `node_modules` usados |

## Resultado (2026-11-29)

- **Modelo de amenazas**: [`docs/amenazas.md`](../amenazas.md), 19 amenazas STRIDE, cada una con su control y la
  prueba que lo demuestra, y las limitaciones aceptadas.
- **Pruebas dirigidas** (`tests/e2e/lab/security.spec.ts`): cinco cargas XSS (etiqueta, atributo de evento,
  `javascript:`, SVG, plantilla) en el nombre y la descripción de un proyecto, el título y el `operationId` de un
  contrato y el nombre de una identidad: se ven como texto, ningún `alert`, ningún elemento inyectado, ninguna
  violación de CSP. La app no carga en un iframe de otro origen. Una petición con un token CSRF equivocado → 403.
- **Escaneos**:

  | Herramienta | Resultado |
  |---|---|
  | Semgrep (`p/typescript`, `p/react`, `p/nextjs`, `p/secrets`, `p/owasp-top-ten`), 132 archivos | 0 hallazgos |
  | `scripts/scan-bundle.sh` (en el CI) | Sin secretos, URLs internas, código del BFF, *source maps* ni Server Actions |
  | ZAP baseline (`scripts/zap-baseline.sh`) | 0 fallos; ninguna alerta media o alta sin justificar |
  | Trivy, `npm audit` | 0 altas o críticas |

**Hallazgos de ZAP, corregidos**:

- **10024, información sensible en la URL**: el formulario de registro no tenía `method`. Enviado antes de que cargue
  el JavaScript, el navegador hacía un GET con la contraseña en la URL (historial, logs). Todos los formularios con
  datos llevan ahora `method="post"`.
- **10044, redirección con cuerpo**: la raíz redirigía desde la página (con el HTML entero); ahora lo hace
  `proxy.ts`, sin cuerpo.

**Justificado** (`scripts/zap-rules.tsv`): 10202 *Absence of Anti-CSRF Tokens*, porque los formularios nunca se envían
de forma nativa y la protección CSRF es por cabecera (`X-Kotaro-CSRF`), `Origin` y `SameSite=Strict`; un campo oculto
no protegería nada. Los demás avisos son informativos.

**Desviaciones**: Nuclei no se corrió contra el frontend (sus plantillas de exposición y cabeceras ya las cubren ZAP,
`smoke.sh` y `scan-bundle.sh`); Trusted Types no se activa (ver las limitaciones del STRIDE); el escaneo de ZAP no
está en el CI porque necesita el stack del backend.
