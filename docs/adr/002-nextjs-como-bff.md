# ADR-002 · Next.js como pantallas y BFF

- **Estado**: aceptado (2026-11-29, fase 0)
- **Decisión del plan**: F2, F4

## Contexto

La guía del backend ([`docs/plataforma/frontend.md`](https://github.com/kikisaito/kotaro/blob/main/docs/plataforma/frontend.md) §1–§4)
recomienda un BFF: la API no acepta orígenes ajenos (sin CORS), `EventSource` no puede mandar `Authorization`, las
descargas binarias deben relevarse sin guardarse, y los tokens no deben llegar al navegador.

## Decisión

Un solo proyecto **Next.js 16 (App Router) + TypeScript estricto** sirve las pantallas (React) y el BFF (route
handlers en `src/app/bff/`, código de servidor en `src/server/` marcado con `server-only`).

El BFF llama a la API **por la red interna de Docker** (`KOTARO_API_URL=http://platform-api:8000`), no por el gateway
público. La red `platformapi` solo une al frontend con la API: el frontend no ve la base de datos.

El frontend se publica en su propio `server` del gateway de la plataforma, `https://localhost:9444`. La API sigue en
`:9443` para sus herramientas (Schemathesis, `validate-lab.py`, `contract-client.py`, el CI) y su contrato
(`servers: https://localhost:9443`); en un despliegue real, `:9443` puede dejar de publicarse porque el único cliente
de la API es el BFF.

## La IP real del usuario

La API limita el login a 5 intentos por minuto **por IP** y guarda la IP en la bitácora; confía en un solo salto
(`ProxyFix(x_for=1)`). Cadena:

```
navegador ──▶ gateway :9444   pone X-Forwarded-For = $remote_addr (la IP real)
          ──▶ Next.js          el BFF reenvía ese valor (un solo valor, nunca el que mande el navegador)
          ──▶ platform-api     ProxyFix toma ese último valor como remote_addr
```

Si el BFF no reenviara la IP, todos los usuarios compartirían la del contenedor y uno bloquearía a todos. Si la
reenviara tal como la manda el navegador, cualquiera podría falsearla. La fase 1 lo prueba en los dos sentidos.

## Alternativas

| Alternativa | Por qué no |
|---|---|
| SPA (Vite) + API con CORS y tokens en el navegador | Va contra la guía: tokens al alcance de un XSS, CORS abierto en la API |
| SPA + BFF aparte (Express, Fastify) | Dos servicios y dos despliegues para lo que Next ya trae |
| Frontend en `/` de `:9443` con la API en `/api/` | Rompe el contrato publicado y todas las herramientas del backend que usan la raíz de `:9443` |

## Consecuencias

- Todas las páginas se renderizan por petición (lo exige la CSP con nonce, ADR-005).
- Next 16 cambió convenciones (por ejemplo `middleware` → `proxy.ts`): antes de usar una API de Next, se lee su guía
  en `node_modules/next/dist/docs/` (ver `AGENTS.md`).
