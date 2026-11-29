# Fase 0 · Decisiones y esqueleto

[← Plan](../../PLAN.md) · Siguiente: [Fase 1 →](fase-01-contrato-y-bff.md)

## Objetivo

Dejar el repositorio listo para trabajar: decisiones escritas, proyecto Next.js vacío pero endurecido, CI completo y
el servicio integrado detrás del gateway de la plataforma. Al terminar, `https://localhost:9444/` sirve una página del
frontend y nada más cambia para el usuario.

> **Estado: hecha** (2026-11-29). Ver «Resultado» al final.

## Depende de

- Backend en `main` (fase 12 terminada): `docker compose up` levanta la plataforma en `:9443`.
- Node 24 LTS y npm 11 en la máquina.

## Entregables

### Decisiones (ADRs en `docs/adr/`)

| ADR | Tema | Contenido mínimo |
|---|---|---|
| 001 | Repositorio propio y contrato fijado | Por qué separado del backend; cómo se trae el contrato (archivo + sha256) |
| 002 | Next.js como BFF | Alternativas (SPA + API con CORS, SPA + BFF aparte); por qué un solo proyecto |
| 003 | Sesión en el servidor | Tokens fuera del navegador; cookie opaca; refresco serializado; qué pasa al reiniciar el proceso |
| 004 | Lista blanca de operaciones | El BFF no es un proxy genérico |
| 005 | CSP estricta con nonce | Sin `unsafe-inline` ni `unsafe-eval`; Tailwind compilado |
| 006 | Estrategia de pruebas | Vitest, MSW generado del contrato, Playwright contra el laboratorio |

### Proyecto

- `create-next-app` con App Router, TypeScript (`strict`, `noUncheckedIndexedAccess`), `src/`, alias `@/`.
- Estructura:

  ```
  src/
    app/            rutas (pantallas) y route handlers del BFF en app/bff/
    server/         código solo de servidor (sesión, cliente de la API); `import "server-only"`
    lib/            código compartido sin secretos (formatos, errores, utilidades)
    components/     componentes de UI
    contract/       openapi.yaml fijado + tipos generados (fase 1)
    i18n/           catálogos de textos
  tests/            unit/, e2e/
  ```

- ESLint (config de Next + `@typescript-eslint/strict`, regla que prohíbe `dangerouslySetInnerHTML`,
  `localStorage`, `sessionStorage` y `eval`), Prettier, `tsc --noEmit`.
- `next.config.ts`: `poweredByHeader: false`, `output: "standalone"`, `reactStrictMode`, sin imágenes remotas.
- `middleware.ts` con la CSP con nonce por petición y las cabeceras de seguridad (las mismas que el gateway, más
  `script-src 'nonce-…' 'strict-dynamic'`).
- Página `/` provisional con el estado de salud (`getHealth` desde el servidor).
- `.env.example` con `KOTARO_API_URL=http://platform-api:8000`, `SESSION_SECRET`, `PUBLIC_ORIGIN=https://localhost:9443`.

### Integración con el backend (commit en el repo `kotaro`)

- `docker-compose.yml`: servicio `platform-web` en el perfil `web` (imagen de este repo, usuario sin root, sistema de
  archivos de solo lectura, `cap_drop: ALL`, límites de memoria y de procesos), en la red `platformweb` con el gateway y
  `platformapi` con la API. Las dos son internas: el frontend no ve la BD ni sale a internet.
- `nginx/platform.conf`: un `server` nuevo en `:9444` → `platform-web:3000`. La API **sigue** en `:9443` (su contrato,
  sus herramientas y su CI la usan ahí; ver ADR-002). En `:9444`: `client_max_body_size 6m` en la ruta del BFF que
  sube contratos, SSE sin buffer en la que releva los eventos, la zona de login en `/bff/session`, y una CSP mínima
  solo cuando la respuesta no trae la de Next (errores del propio Nginx).
- La IP real: el gateway pone `X-Forwarded-For`; que el BFF la reenvíe se prueba en la fase 1, con el BFF.

### CI (`.github/workflows/ci.yml`)

| Job | Qué |
|---|---|
| `lint` | ESLint, Prettier, `tsc` |
| `test` | Vitest con cobertura |
| `build` | `next build` |
| `audit` | `npm audit --audit-level=high` y licencias |
| `secrets` | gitleaks (misma config que el backend) |
| `image` | Build del Dockerfile y Trivy (sin vulnerabilidades altas o críticas) |

Más `pre-commit` con gitleaks y Prettier, y Dependabot semanal.

### Dockerfile

Multi-etapa (`deps` → `build` → `runtime` con `node:24-alpine`), `output: standalone`, usuario `node`,
`HEALTHCHECK`, sin `npm` en la imagen final.

## Pruebas

- Unidad: la función que arma la CSP (nonce distinto por petición, sin `unsafe-*`).
- Humo (`scripts/smoke.sh`): 200 en `/`, una sola CSP, con nonce y sin `unsafe-*`, cada `<script>` con el nonce de su
  petición, nonce distinto en cada petición, cabeceras, sin `X-Powered-By`, 404, y aviso si no hay API.
- La API sigue respondiendo en `https://localhost:9443/health`.

## ✅ Criterio de aceptación

- La página provisional se ve en `https://localhost:9444/` y muestra el estado de la API.
- Los 6 jobs del CI en verde; Trivy sin altas ni críticas.
- Los 6 ADRs escritos.
- El backend sigue con su CI en verde tras el cambio del gateway (sus pruebas que llamaban a `:9443` apuntan a la red
  interna o a un puerto de pruebas).

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Romper las pruebas del backend que usan `:9443` | Evitado: el frontend va en `:9444` y la API no se mueve |
| Next.js añade scripts en línea que rompen la CSP | Usar el nonce que Next propaga desde `middleware`; prueba de humo en el navegador desde esta fase |

## Resultado (2026-11-29)

| Comprobación | Resultado |
|---|---|
| Build de producción | Next.js 16.4.6, todas las rutas dinámicas (`ƒ`), sin prerenderizado parcial |
| `scripts/smoke.sh` en local y por el gateway (`:9444`) | Todo en verde: 9 `<script>`, todos con el nonce |
| Navegador real | Sin violaciones de CSP en la consola, ningún recurso bloqueado, el runtime de Next carga |
| Frontend caído | El gateway responde su 502 en HTML con `default-src 'none'` |
| Aislamiento del contenedor | Usuario 1000, sistema de archivos de solo lectura, sin npm; `platform-db` no resuelve; sin salida a internet |
| API | Sigue en `https://localhost:9443/health` y `/openapi.yaml` |
| ESLint | Bloquea `localStorage`, `sessionStorage`, `eval` y `dangerouslySetInnerHTML` (probado con un archivo de prueba) |
| Trivy | Imagen: 0 altas o críticas. Dockerfile: 0 configuraciones inseguras |
| `npm audit` | 0 vulnerabilidades |
| gitleaks | Sin secretos en lo versionado. En `.next/` (ignorado por git) hay claves que Next genera en cada build, entre ellas la de las Server Actions, que va dentro de la imagen: no se usan Server Actions; queda para el STRIDE de la fase 11 |

**Hallazgos de la fase**:

- Next 16 renombró `middleware` a `proxy.ts`, y su prerenderizado parcial (`cacheComponents`, activo en la plantilla)
  es incompatible con la CSP con nonce: apagado.
- La página `/_not-found` salía estática, sin nonce: el layout raíz fuerza el render por petición.
- El plan ponía el frontend en la raíz de `:9443`: eso rompía el contrato y las herramientas del backend. Pasó a
  `:9444`.
- `scripts/smoke.sh` dejaba el servidor de prueba vivo (mataba el subshell, no `node`): corregido con `exec`.
