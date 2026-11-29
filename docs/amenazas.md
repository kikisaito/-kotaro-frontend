# Modelo de amenazas del frontend y el BFF (STRIDE)

Fase 11 · 2026-11-29. Complementa el STRIDE de la plataforma del backend
([`docs/plataforma/amenazas.md`](https://github.com/kikisaito/kotaro/blob/main/docs/plataforma/amenazas.md)). Cada
amenaza lleva su control y la prueba que lo demuestra; las pruebas corren en el CI salvo las marcadas `@lab`, que
necesitan el stack del backend en modo laboratorio.

## Activos y fronteras

```
 navegador (datos no confiables de la API auditada)
     │ cookie __Host-kotaro_sid + X-Kotaro-CSRF
     ▼
 gateway :9444 ── TLS, límites por IP, HSTS, X-Forwarded-For = IP real
     ▼
 platform-web (Next.js: pantallas + BFF) ── sesiones en memoria: access y refresh tokens
     ▼ red interna platformapi (sin la BD)
 platform-api
```

Activos: los tokens de la API (en la memoria del BFF), la sesión del navegador, las credenciales de prueba que el
usuario escribe en los formularios, los hallazgos y la evidencia, `SESSION_SECRET`.

## Amenazas

| # | STRIDE | Amenaza | Control | Prueba |
|---|---|---|---|---|
| T1 | Elevación | **XSS** por datos del usuario o de la API auditada (nombres, descripciones, títulos de contrato, `operationId`, evidencia, `found`, bitácora) | React escapa todo; ESLint prohíbe `dangerouslySetInnerHTML` y `eval`; la evidencia va en `<pre>` como texto; los enlaces de referencias solo si son `https://`; CSP con nonce y `strict-dynamic`, sin `unsafe-*` | `tests/e2e/lab/security.spec.ts` (cinco cargas en proyecto, contrato e identidad: ningún `alert`, ningún elemento inyectado, ninguna violación de CSP); `catalog.spec.ts` (evidencia con `<script>`); `scripts/smoke.sh` (CSP); lint |
| T2 | Elevación | Scripts o estilos inyectados por dependencias | CSP sin `unsafe-inline`: los atributos `style` del HTML del servidor y las etiquetas `<style>` sin nonce se bloquean. Se encontraron y corrigieron tres casos (pestañas y avisos de Radix, `react-remove-scroll`) | `watchPage` falla con cualquier error de CSP en todas las pruebas de navegador |
| T3 | Suplantación | **Robo de los tokens** de la API desde el navegador | Los tokens no salen del BFF (ADR-003); el navegador solo tiene una cookie opaca `HttpOnly`; ESLint prohíbe `localStorage` y `sessionStorage` | `tests/unit/bff.test.ts` (ninguna respuesta lleva un token); `tests/integration/bff.int.test.ts` (búsqueda de JWT, `access_token` y `refresh_token` en toda una corrida real) |
| T4 | Suplantación | Robo o fijación de la cookie de sesión | `__Host-` + `Secure` + `SameSite=Strict` + `HttpOnly`; id de 256 bits firmado con HMAC; se rota al entrar; caduca por inactividad (30 min) y en absoluto (12 h); se invalida al salir, al cambiar la contraseña y al activar o quitar el MFA | `tests/unit/session.test.ts`, `bff.test.ts` (fijación, alteración, caducidad, `endsSession`), integración (banderas de la cookie) |
| T5 | Manipulación | **CSRF** | Toda petición que cambia algo exige `Origin` propio (o `Sec-Fetch-Site: same-origin`) y `X-Kotaro-CSRF` con el token de la sesión; sin CORS | `bff.test.ts` (cuatro variantes rechazadas), integración y `security.spec.ts` (token equivocado → 403) |
| T6 | Manipulación | **Clickjacking** | `frame-ancestors 'none'` y `X-Frame-Options: DENY` en todo, también en los errores del gateway | `security.spec.ts` (la app no carga en un iframe ajeno), `smoke.sh` |
| T7 | Elevación | **El BFF como proxy abierto** (SSRF hacia la red interna, saltarse el refresco) | Lista blanca por método y ruta del contrato; parámetros UUID o entero; sin `%`, `..`, `//`, `;`; `login`, `refreshTokens` y `logout` no se exponen; la URL de la API es fija | `bff.test.ts` (15 rutas maliciosas → 404 sin tocar la API), `contract.test.ts`, integración |
| T8 | Manipulación | Inyección de cabeceras hacia la API | Solo se reenvían `Content-Type`, `Accept`, `X-Request-ID`, `User-Agent` (recortado) y `X-Forwarded-For` validado como IP; nunca `Cookie` ni `Authorization` del navegador | `bff.test.ts` (cabeceras), integración |
| T9 | Repudio / DoS | **IP falseada** para burlar el límite de login | El gateway sobrescribe `X-Forwarded-For`; el BFF reenvía solo el último valor y solo con `TRUST_PROXY`; la API confía en un salto | `bff.test.ts`, integración (falsear la cabecera no evita el 429) y la prueba desde la red interna (IP A frenada, IP B no) |
| T10 | Divulgación | Secretos o código del servidor en el bundle; *source maps* | Sin `NEXT_PUBLIC_*`; `server-only` en `src/server/`; `productionBrowserSourceMaps: false` | `scripts/scan-bundle.sh` en el CI (`SESSION_SECRET`, `KOTARO_API_URL`, `platform-api`, código del BFF, `.map`, `"use server"`) |
| T11 | Divulgación | Claves que Next genera en cada build y viajan en la imagen (cifrado de Server Actions, *preview mode*) | No se usan Server Actions ni el modo *preview*; el escaneo falla si aparece un `"use server"` | `scan-bundle.sh` |
| T12 | Divulgación | Credenciales de prueba que el usuario escribe, retenidas en el navegador | Los secretos de las identidades viven en el estado del formulario y se descartan al cerrarlo; al editar empiezan vacíos; la contraseña entre los dos pasos del login se borra al terminar, al cancelar o a los 2 min; el secreto TOTP no entra en la caché | `tests/e2e/lab/project.spec.ts` (la contraseña no está en la página ni al editar), `accounts.spec.ts` (el secreto no vuelve al ir atrás) |
| T13 | Divulgación | Redirección abierta tras entrar (`volver=`) | `safeReturnPath`: solo rutas propias relativas | `tests/unit/guards.test.ts` |
| T14 | Divulgación | El reporte HTML (de la API) ejecutándose dentro de la app | Se abre en otra pestaña con la CSP de la API (`default-src 'none'`); nunca se inserta en el DOM de la app | `project.spec.ts` (CSP y cero `<script>`) |
| T15 | DoS | Agotar el BFF con SSE o descargas | El SSE y los binarios se relevan como *stream* (sin guardarse), se cortan cuando se va el navegador; 2 streams por usuario en la API, con sondeo de respaldo; límites del gateway | `project.spec.ts` (tres pestañas), `bff.test.ts` (relevo) |
| T16 | DoS | Ráfagas de precarga de Next contra el gateway | Sin precarga en los enlaces de listas largas | `project.spec.ts` (cero 429 en todo el recorrido) |
| T17 | Suplantación | Paquete de protección alterado en tránsito | El sha256 se calcula en el navegador y se compara con `X-Package-SHA256` | `project.spec.ts` («Descargado e íntegro») |
| T18 | Manipulación | Dependencia npm comprometida | `npm ci --ignore-scripts` en el CI y en la imagen; versiones exactas; `npm audit` y Dependabot; Trivy en la imagen | CI (`audit`, `image`) |
| T19 | Divulgación | Mensajes de error que revelan detalles | Mensajes propios por `code`; nunca el `title` de la API ni trazas; solo la referencia (`request_id`) | `tests/unit/errors.test.ts` |

## Limitaciones conocidas (aceptadas en la v1)

- **La cookie robada sirve mientras viva la sesión** (como un token robado). Mitigado por `HttpOnly`, la CSP y las
  caducidades; se invalida al salir o cambiar la contraseña. No se ata a la IP: rompería a quien cambia de red.
- **Sesiones en memoria**: un reinicio del contenedor cierra todas; una sola instancia (ADR-003).
- **Trusted Types** no está activado: Next 16 no lo garantiza en todo su runtime. La CSP con nonce y la regla de lint
  cubren el mismo riesgo.

## Escaneos de la fase 11

| Herramienta | Contra qué | Resultado |
|---|---|---|
| Semgrep (`p/typescript`, `p/react`, `p/nextjs`, `p/secrets`, `p/owasp-top-ten`) | `src/` y `scripts/` (132 archivos) | 0 hallazgos |
| `scripts/scan-bundle.sh` | `.next/static` | Limpio |
| Trivy | Imagen y Dockerfile | 0 altas o críticas |
| `npm audit` | Dependencias | 0 vulnerabilidades |
| ZAP baseline | `https://localhost:9444` | Ver `docs/fases/fase-11-seguridad.md` |
