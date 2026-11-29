# Fase 0 · Decisiones y esqueleto

[← Plan](../../PLAN.md) · Siguiente: [Fase 1 →](fase-01-contrato-y-bff.md)

## Objetivo

Dejar el repositorio listo para trabajar: decisiones escritas, proyecto Next.js vacío pero endurecido, CI completo y
el servicio integrado detrás del gateway de la plataforma. Al terminar, `https://localhost:9443/` sirve una página del
frontend y nada más cambia para el usuario.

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

- `docker-compose.yml`: servicio `platform-web` (imagen de este repo, usuario sin root, sistema de archivos de solo
  lectura, `cap_drop: ALL`, límite de memoria), en la red `frontnet` con el gateway y `platformnet` con la API.
- `nginx/platform.conf`: `location /` → `platform-web:3000`; la API deja de estar en el gateway (el BFF la llama por la
  red interna); `client_max_body_size 6m` en la ruta del BFF que sube contratos; SSE sin buffer en la ruta del BFF que
  releva los eventos (`proxy_buffering off`).
- Comprobar que `ProxyFix(x_for=1)` sigue dando la IP real: el gateway pone `X-Forwarded-For` y el BFF lo reenvía.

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
- Humo: `curl -k https://localhost:9443/` devuelve 200, `Content-Security-Policy` con nonce y sin `X-Powered-By`.
- La API ya no responde por el gateway (`curl -k https://localhost:9443/auth/login` → lo atiende el frontend, 404).

## ✅ Criterio de aceptación

- La página provisional se ve en `https://localhost:9443/` y muestra el estado de la API.
- Los 6 jobs del CI en verde; Trivy sin altas ni críticas.
- Los 6 ADRs escritos.
- El backend sigue con su CI en verde tras el cambio del gateway (sus pruebas que llamaban a `:9443` apuntan a la red
  interna o a un puerto de pruebas).

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Romper las pruebas del backend que usan `:9443` | Mantener un `location /api/` solo en el perfil de pruebas, o publicar la API en otro puerto local para el CI |
| Next.js añade scripts en línea que rompen la CSP | Usar el nonce que Next propaga desde `middleware`; prueba de humo en el navegador desde esta fase |
