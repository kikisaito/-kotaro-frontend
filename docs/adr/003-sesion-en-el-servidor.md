# ADR-003 · Sesión en el servidor

- **Estado**: aceptado (2026-11-29, fase 0; se implementa en la fase 1)
- **Decisión del plan**: F3

## Contexto

La API entrega un access token JWT de 15 min y un refresh token **de un solo uso**: reusar uno ya usado revoca todas
las sesiones de la cuenta (ADR-014 del backend, contención del robo de sesión). Con varias pestañas que refrescan a
la vez desde el navegador, la segunda sería tratada como un robo.

## Decisión

- El navegador solo tiene una cookie opaca: `__Host-kotaro_sid`, 256 bits aleatorios, `HttpOnly; Secure;
  SameSite=Strict; Path=/`, firmada con `SESSION_SECRET`. El id se rota al iniciar sesión.
- Los tokens viven en el servidor, en un `SessionStore` (interfaz `get` / `set` / `delete` / `withLock`). La v1 usa
  memoria del proceso.
- Los refrescos se **serializan por sesión** (`withLock`): las peticiones que esperan reutilizan el par nuevo, y el
  mismo refresh token nunca se manda dos veces.
- Caducidad por inactividad (30 min) y absoluta (12 h).
- El ESLint del proyecto prohíbe `localStorage` y `sessionStorage`.

## Alternativas

| Alternativa | Por qué no |
|---|---|
| Access en memoria del navegador y refresh en cookie (la sugerencia del plan del backend) | El access sigue al alcance de un XSS, y la serialización entre pestañas exige coordinarlas (BroadcastChannel, locks) |
| Tokens en una cookie cifrada (JWE) sin estado en el servidor | Sobrevive a reinicios, pero dos peticiones simultáneas con la misma cookie vieja refrescan dos veces, salvo que haya un candado compartido, y entonces ya hay estado |
| PostgreSQL o Redis como almacén desde el principio | Otro servicio o más permisos en la BD de la plataforma para la v1 |

## Consecuencias

- Al reiniciar el proceso se pierden las sesiones: los usuarios vuelven a entrar (aceptado en la v1).
- Una sola instancia del frontend: con varias, el candado en memoria no basta y hay que cambiar el `SessionStore`.
- Robar la cookie da acceso mientras la sesión viva, igual que robar un token. Se mitiga con `HttpOnly`, la CSP y las
  caducidades, y se invalida al salir, al cambiar la contraseña o al activar el MFA.
