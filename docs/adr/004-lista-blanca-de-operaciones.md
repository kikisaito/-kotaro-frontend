# ADR-004 · Lista blanca de operaciones en el BFF

- **Estado**: aceptado (2026-11-29, fase 0; se implementa en la fase 1)

## Contexto

Un BFF que reenvía cualquier ruta es un proxy abierto hacia la red interna, y un atajo para saltarse lo que solo el
BFF debería hacer (por ejemplo, llamar a `refreshTokens` con un token propio).

## Decisión

- `src/contract/operations.ts` se **genera** del contrato: `operationId` → método, plantilla de ruta, si exige sesión
  y el tipo de cuerpo y de respuesta (`json`, `sse`, `binary`, `html`).
- `/bff/[...path]` solo atiende un método y una ruta que coincidan con una operación. Todo lo demás es 404 **sin
  llamar a la API**. Las rutas se comparan después de normalizar (sin `..`, sin `//`, sin codificaciones dobles) y los
  parámetros de ruta solo admiten el patrón de su esquema (UUID, entero).
- `login`, `refreshTokens` y `logout` no se exponen: los usa el BFF desde `/bff/session`.
- Cabeceras hacia la API: solo `Content-Type`, `Accept`, `X-Request-ID`, `X-Forwarded-For` (ADR-002) y
  `Authorization` desde la sesión. Hacia el navegador, nunca `Set-Cookie` de la API.

## Consecuencias

- Una operación nueva del backend no está disponible hasta que se actualiza el contrato fijado (ADR-001), y es lo
  que se quiere.
- Las pruebas de la fase 1 hacen *fuzzing* de rutas contra la lista blanca.
