# Fase 1 · Contrato y BFF

[← Fase 0](fase-00-decisiones-y-esqueleto.md) · [Plan](../../PLAN.md) · Siguiente: [Fase 2 →](fase-02-sistema-de-diseno.md)

> **Estado: hecha** (2026-11-29). Ver «Resultado» al final.

## Objetivo

Que toda llamada a la API pase por un BFF seguro y tipado desde el contrato: el navegador habla con `/bff/*` usando
una cookie opaca; el BFF guarda los tokens, los refresca sin carreras, reenvía solo operaciones del contrato y traduce
los errores a un formato único. Ninguna pantalla todavía: esta fase es la base de todas.

## Depende de

Fase 0.

## Operaciones del contrato

Todas (59) quedan en la lista blanca. Las que usa el propio BFF: `login`, `refreshTokens`, `logout`, `getMe`,
`getHealth`, `getReady`, `getContract`.

## Entregables

### Contrato

- `src/contract/openapi.yaml` copiado del backend y `src/contract/openapi.sha256`.
- `npm run contract:sync` (trae el archivo de una ruta o URL y actualiza el sha256) y `npm run contract:gen`
  (`openapi-typescript` → `src/contract/schema.d.ts`).
- Prueba de CI: los tipos generados coinciden con el YAML fijado (si alguien actualizó el YAML sin regenerar, falla).
- Prueba de integración: el `getContract` de la API en marcha tiene el mismo sha256 que el fijado (aviso si difiere).
- `src/contract/operations.ts` **generado**: `operationId` → `{method, path, auth, bodyKind, responseKind}`
  (`json`, `sse`, `binary`, `html`).

### Sesión (`src/server/session/`)

- Interfaz `SessionStore` (`get`, `set`, `delete`, `withLock`) con implementación en memoria (Map + caducidad).
- Cookie `kotaro_sid`: 256 bits aleatorios, `HttpOnly; Secure; SameSite=Strict; Path=/`, firmada con `SESSION_SECRET`.
  El id se rota al iniciar sesión (fijación de sesión).
- La sesión guarda: `access_token`, `expires_at`, `refresh_token`, `user` (de `getMe`), `mfa_session` (si se entró con
  segundo factor) y `csrf`.
- Caducidad por inactividad (30 min) y absoluta (12 h), las dos configurables.

### Refresco serializado

- Antes de cada llamada: si al access token le quedan < 60 s, refresca dentro de `withLock(sid)`. Las peticiones que
  esperan el candado reutilizan el par nuevo; **nunca** se manda dos veces el mismo refresh token.
- Si la API responde 401 a una llamada con un token vigente: **un** refresco y **un** reintento (solo si la operación
  es idempotente o no llegó a ejecutarse); si vuelve a fallar, la sesión se borra y el cliente recibe
  `session_expired`.
- Si `refreshTokens` responde 401 (reuso detectado o sesión cortada): borrar la sesión y mandar al login con el aviso
  «Tu sesión se cerró por seguridad».

### Reenvío (`src/app/bff/[...path]/route.ts`)

- Resuelve la ruta contra `operations.ts`; si no es una operación del contrato (método + plantilla de ruta), 404 sin
  llamar a la API.
- Reenvía solo: el cuerpo, `Content-Type`, `Accept`, `X-Request-ID` y `X-Forwarded-For` (la IP que puso el gateway).
  Nunca `Cookie`, `Authorization` ni cabeceras del navegador.
- Pone `Authorization: Bearer` desde la sesión.
- Respuestas: copia el estado, `Content-Type`, `Retry-After`, `X-Request-ID`, `Content-Disposition`,
  `X-Package-SHA256`; nunca `Set-Cookie` de la API.
- Binarios y SSE: se relevan como *stream* (sin leerlos ni guardarlos). El SSE se implementa en la fase 7.
- `login`, `refreshTokens` y `logout` **no** se exponen tal cual: el BFF tiene `/bff/session` (POST entra, DELETE sale)
  que guarda los tokens y devuelve solo el `User`.
- Límite de cuerpo: 16 KB, salvo `importContract` (6 MB), igual que el gateway.

### CSRF

- Toda petición que no sea GET/HEAD exige `Origin` = `PUBLIC_ORIGIN` y la cabecera `X-Kotaro-CSRF` con el token de la
  sesión (lo entrega `GET /bff/session`). Si no: `403 csrf_failed` en formato RFC 9457.

### Cliente del navegador (`src/lib/api/`)

- `openapi-fetch` con `baseUrl: "/bff"`, tipado por `schema.d.ts`.
- `ApiError` construido desde `application/problem+json`: `code`, `status`, `title`, `requestId`, `errors[]`,
  `retryAfter` y los campos extra (`current_version`, `current_status`, `reason`, `available`…), con tolerancia a
  campos desconocidos.
- `code` desconocido → se trata como su genérico por estado (`4xx` → `bad_request`, `5xx` → `internal_error`).
- Integración con TanStack Query: `retry` solo para `unavailable`/red, nunca para 4xx; 429 espera `Retry-After`.

## Pruebas

| Prueba | Comprueba |
|---|---|
| Concurrencia del refresco | 50 peticiones simultáneas con el access vencido → **1** llamada a `refreshTokens`, 50 respuestas correctas |
| Reuso | Simular 401 de `refreshTokens` → sesión borrada, `session_expired` |
| Lista blanca | `/bff/admin/../auth/refresh`, rutas con `%2e%2e`, métodos no declarados, `operationId` inventado → 404 sin tocar la API |
| Cabeceras | La API simulada nunca recibe `Cookie`; el navegador nunca recibe un token (búsqueda de `eyJ` y del refresh en todas las respuestas) |
| CSRF | Sin `Origin`, con otro `Origin`, sin cabecera o con otra → 403 |
| IP real | El `X-Forwarded-For` que llega a la API es el del gateway, no el del BFF ni el que mande el navegador |
| Errores | Cada forma de problem+json del contrato se convierte en `ApiError`; un cuerpo no JSON en un 502 también |
| Contrato | Tipos regenerados = tipos en el repo |

Con la API simulada por MSW (fase 1 genera los manejadores base desde los ejemplos del contrato) y una prueba de
integración contra la API real del compose.

## ✅ Criterio de aceptación

- 50 refrescos concurrentes de una sesión = un solo `refreshTokens`.
- Ninguna respuesta al navegador contiene un access o refresh token.
- El BFF responde 404 a todo lo que no sea una de las 59 operaciones.
- Cinco logins fallidos desde dos IP distintas bloquean solo a la IP que los hizo.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| La sesión en memoria se pierde al reiniciar | Aceptado en v1 (los usuarios vuelven a entrar); `SessionStore` permite cambiar a PostgreSQL |
| Varias instancias del BFF rompen el candado | v1 con una instancia; documentado en el ADR-003 |
| Reintentos que duplican una acción (crear, aceptar) | Solo se reintenta lo idempotente o lo que respondió 401 antes de ejecutarse |

## Resultado (2026-11-29)

| Pieza | Dónde |
|---|---|
| Contrato fijado (sha256 `ebed9d59…`), tipos y lista blanca generados | `src/contract/`, `scripts/contract.mjs` (`contract:sync`, `contract:gen`, `contract:check`; este último en el CI) |
| Lista blanca: método + ruta del contrato; parámetros UUID o entero; solo la query declarada | `src/server/bff/match.ts` |
| Sesión en memoria con candado por sesión y caducidad (30 min de inactividad, 12 h absoluta) | `src/server/session/store.ts` |
| Cookie `__Host-kotaro_sid` firmada (HMAC-SHA256), id de 256 bits rotado al entrar | `src/server/session/cookie.ts` |
| Refresco serializado; un 401 `unauthenticated` = un refresco y un reintento | `src/server/bff/tokens.ts` |
| Reenvío, relevo de SSE y binarios, CSP de la API (la del reporte HTML) o `default-src 'none'` | `src/server/bff/forward.ts` |
| `/bff/session`: entrar, ver (con el token CSRF) y salir | `src/server/bff/session.ts` |
| CSRF: `Origin` (o `Sec-Fetch-Site: same-origin`) + `X-Kotaro-CSRF` | `src/server/bff/csrf.ts` |
| Cliente del navegador (`openapi-fetch`), `ApiError` y reintentos de TanStack Query | `src/lib/api/` |

Las operaciones que cortan todas las sesiones (`changePassword`, `activateMfa`, `disableMfa`, `deleteAccount`) borran
también la del BFF y responden `X-Kotaro-Session: ended`; las que devuelven el `User` actualizan el de la sesión.

**Pruebas**: 84 unitarias (Vitest, con una API falsa que imita el refresh de un solo uso, la contención del reuso y el
límite de login por IP) y 10 de integración contra el stack real por el gateway (`npm run test:integration`).

| Criterio | Resultado |
|---|---|
| 50 peticiones simultáneas con el access vencido | 1 `refreshTokens`, 50 respuestas 200, ningún refresh reusado |
| Ningún token al navegador | Ni en cuerpos ni en cabeceras de toda la corrida de integración (búsqueda de JWT, `access_token`, `refresh_token`) |
| Lista blanca | 404 sin llamar a la API para `refresh`, `login`, `logout`, `..`, `%2e%2e`, `%2F`, `//`, `;`, UUID e enteros inválidos, mayúsculas, métodos no declarados |
| IP real | Desde la red interna: 5 fallos desde la IP A → 429 para A, la IP B sigue en 401. Desde fuera: falsear `X-Forwarded-For` no sirve (el gateway la sobrescribe) |

**Hallazgos de la fase**:

- La integración encontró `X-Request-ID` **duplicado** en las respuestas del frontend (lo ponían el gateway y el BFF):
  `proxy_hide_header X-Request-ID` en el `server` `:9444`.
- `prettier --write` reformateaba el `openapi.yaml` fijado y cambiaba su sha256: excluido de Prettier.
- Vite reserva `BASE_URL`: la integración usa `KOTARO_WEB_URL`.
- En lugar de MSW, las pruebas del BFF inyectan un `fetch` falso (`tests/support/fake-api.ts`): más simple para
  probar el servidor. MSW queda para las pantallas (fase 2 en adelante).
