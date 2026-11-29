# ADR-001 · Repositorio propio y contrato fijado

- **Estado**: aceptado (2026-11-29, fase 0)
- **Decisión del plan**: F1

## Contexto

El backend de Kotaro ([`kikisaito/kotaro`](https://github.com/kikisaito/kotaro)) terminó sus fases 0–12 con un
contrato OpenAPI 3.1 generado del código y verificado en cada prueba (59 operaciones). El frontend tiene otro
lenguaje, otras dependencias, otro ritmo de cambios y otro CI.

## Decisión

- El frontend vive en su propio repositorio (`kotaro-frontend`).
- El contrato se **copia** a `src/contract/openapi.yaml` junto con su sha256 (fase 1), en lugar de leerlo del otro
  repositorio en cada build. Actualizarlo es un cambio explícito (`npm run contract:sync`), revisable en un PR.
- El CI falla si el YAML fijado y los tipos generados no coinciden, y una prueba de integración avisa si la API en
  marcha sirve un contrato con otro sha256.

## Alternativas

| Alternativa | Por qué no |
|---|---|
| Monorepo (frontend dentro de `kotaro/`) | Mezcla dos cadenas de herramientas (Python y Node) en un CI que ya tarda; el backend es además el blanco de laboratorio |
| Leer el contrato del backend en cada build | Un cambio del backend rompería el frontend sin aviso ni revisión |

## Consecuencias

- Los cambios que piden los dos lados (por ejemplo el servicio en el compose y el gateway) se hacen en dos commits,
  uno por repositorio.
- El contrato del frontend puede quedarse atrás: es visible (sha256) y es una decisión, no un accidente.
