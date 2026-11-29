# ADR-005 · CSP estricta con nonce

- **Estado**: aceptado (2026-11-29, fase 0)
- **Decisión del plan**: F6

## Contexto

Las pantallas muestran datos que vienen de las APIs auditadas, que no son confiables: títulos de hallazgos,
evidencia, nombres de operaciones, el `found` de una verificación fallida. Un XSS daría acceso a la sesión del
analista, aunque los tokens no estén en el navegador (ADR-003).

## Decisión

`src/proxy.ts` (el «middleware» de Next 16) genera en cada petición un nonce de 128 bits y la CSP
(`src/lib/security/headers.ts`):

```
default-src 'self'; script-src 'nonce-…' 'strict-dynamic'; style-src 'self' 'nonce-…';
img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-src 'self'; worker-src 'self';
manifest-src 'self'; media-src 'none'; object-src 'none'; base-uri 'none'; form-action 'self';
frame-ancestors 'none'; upgrade-insecure-requests
```

- Sin `unsafe-inline` en ningún modo. `unsafe-eval` solo en `next dev` (React lo usa para las pilas de error); el CI
  prueba el build de producción (`scripts/smoke.sh`).
- **Todas las páginas se renderizan por petición**: el layout raíz llama a `connection()`. Una página estática no
  tendría nonce y sus scripts quedarían bloqueados. Por lo mismo, `cacheComponents` (prerenderizado parcial) queda
  apagado: Next documenta que es incompatible con la CSP con nonce.
- Tailwind se compila a una hoja estática; nada de estilos en línea propios. Sin fuentes ni scripts de CDNs: la
  fuente es la del sistema.
- Las demás cabeceras (`nosniff`, `X-Frame-Options`, `Referrer-Policy`, COOP, CORP, `Permissions-Policy`) se ponen en
  `next.config.ts` para todas las respuestas, incluidos los estáticos. El `server` del gateway para el frontend
  **no** añade CSP (habría dos y se aplicarían las dos); solo HSTS y `X-Request-ID`.
- `Cache-Control: no-store` en las páginas.

## Consecuencias

- Coste: sin caché de páginas en el servidor ni en una CDN. Para una herramienta con sesión, aceptado.
- `scripts/smoke.sh` comprueba en cada CI que todo `<script>` lleva el nonce de su petición, que el nonce cambia y que
  hay una sola CSP.
