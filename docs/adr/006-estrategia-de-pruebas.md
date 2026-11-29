# ADR-006 · Estrategia de pruebas

- **Estado**: aceptado (2026-11-29, fase 0)
- **Decisión del plan**: F8

## Decisión

| Nivel | Herramienta | Contra qué | Desde |
|---|---|---|---|
| Unidad y componentes | Vitest + Testing Library (jsdom) | Funciones puras, hooks, componentes | Fase 0 |
| BFF | Vitest + MSW | La API simulada, con manejadores generados desde el contrato | Fase 1 |
| Integración | Vitest | La API real del compose (sesión, refresco, IP real) | Fase 1 |
| Humo del build | `scripts/smoke.sh` | El build de producción (CSP, cabeceras, 404) | Fase 0 |
| Accesibilidad | axe-core (Playwright) | El catálogo de componentes y luego cada pantalla | Fase 2 |
| Punta a punta | Playwright | El laboratorio del backend (VAmPI y la API endurecida) | Fase 3 |
| Seguridad | ZAP, Nuclei, Semgrep, cargas XSS | El frontend en marcha | Fase 11 |
| Carga | k6 | El BFF | Fase 12 |

Reglas:

- Cada fase entra con sus pruebas y el CI en verde.
- Las pruebas del BFF se escriben **antes** que las pantallas que lo usan: la sesión, el refresco y la lista blanca
  son lo que más daño haría si fallara.
- MSW se usa para lo que el laboratorio no puede producir a voluntad (valores de enum nuevos, 429, 503, cuerpos raros);
  los flujos reales se prueban contra el laboratorio.
- Para inyectar dependencias en el código del servidor se pasa la función (`fetch`) como parámetro, en vez de
  simular módulos globales.
