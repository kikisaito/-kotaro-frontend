# Fase 3 · Cuentas

[← Fase 2](fase-02-sistema-de-diseno.md) · [Plan](../../PLAN.md) · Siguiente: [Fase 4 →](fase-04-proyectos-y-verificacion.md)

> **Estado: hecha** (2026-11-29). Ver «Resultado» al final.

## Objetivo

Que una persona pueda crear su cuenta, aceptar los términos, entrar (con o sin MFA), gestionar su perfil, activar el
segundo factor y darse de baja, con cada error del backend explicado.

## Depende de

Fases 1 y 2.

## Operaciones del contrato

`register`, `getTerms`, `acceptTerms`, `login`, `refreshTokens` (vía BFF), `logout`, `getMe`, `updateMe`,
`changePassword`, `setupMfa`, `activateMfa`, `disableMfa`, `deleteAccount`.

## Pantallas

| Ruta | Contenido |
|---|---|
| `/registro` | Usuario (3–32, letras, dígitos y `_`), email, contraseña (12–128) con medidor de fortaleza y confirmación. Enlace a los términos (versión de `getTerms`) |
| `/entrar` | Usuario y contraseña; si la API responde `mfa_required`, segundo paso con el código TOTP (6 dígitos, `inputmode="numeric"`, `autocomplete="one-time-code"`) sin volver a pedir la contraseña: el formulario la conserva en su estado (memoria del componente, nunca en almacenamiento ni en la URL) y la borra al terminar, al cancelar o a los 2 min |
| `/terminos` | Texto de uso responsable y versión vigente; botón «Acepto». Se muestra tras el primer login y cada vez que cambie la versión |
| `/cuenta` | Perfil (usuario, email editable, rol, «miembro desde» de `created_at`), cambiar contraseña, MFA, zona de peligro (baja) |
| `/cuenta/mfa` | Asistente: `setupMfa` → QR del `otpauth_uri` (generado en el cliente, sin servicios externos) + secreto para copiar → código → `activateMfa` → aviso «se cerraron tus sesiones» → login |

## Comportamientos

| Situación | Respuesta de la API | Qué hace la interfaz |
|---|---|---|
| Usuario o email ya usados | `409 registration_failed` | «No se pudo crear la cuenta» sin decir cuál (igual que la API) |
| Credenciales incorrectas | `401 invalid_credentials` | Mensaje genérico; el campo de contraseña se vacía |
| Falta el código | `401 mfa_required` | Segundo paso |
| Código incorrecto o repetido | `401 mfa_invalid` | «Código incorrecto»; se puede reintentar |
| Cuenta bloqueada | `429 account_locked` + `Retry-After` | Cuenta atrás; el botón queda desactivado |
| Términos sin aceptar | `getMe.terms.accepted = false` | Redirección a `/terminos` antes de cualquier pantalla de proyectos |
| Términos cambiaron | `409 terms_outdated` (`current_version`) | Volver a mostrar `/terminos` con la versión nueva |
| Cambio de contraseña | 204 (cierra todas las sesiones) | Borrar la sesión del BFF y llevar al login con aviso |
| Contraseña actual incorrecta | `403 wrong_password` | Error en el campo; avisar de que cuenta como intento fallido |
| Activar MFA | 200 (cierra todas las sesiones) | Igual que el cambio de contraseña |
| Admin intenta quitar el MFA | `403 admin_requires_mfa` | La opción no se muestra a admins; si llega el error, se explica |
| Baja | Escribir el usuario exacto + contraseña; `409 active_runs` si hay ejecuciones en curso | Diálogo de confirmación peligrosa; tras el 204, sesión borrada y página de despedida |
| Último admin | `409 last_admin` | Explicación |

- El secreto TOTP y el QR se muestran **una vez**: no se guardan en la caché de TanStack Query ni en el historial
  (`gcTime: 0`, componente sin persistencia), y desaparecen al salir del asistente.
- Guardas de ruta en el servidor (`layout.tsx` del grupo autenticado): sin sesión → `/entrar?volver=<ruta interna>`
  (solo rutas relativas propias, nunca una URL completa: evita redirecciones abiertas).
- «Salir» llama a `logout` y borra la sesión aunque la API falle.

## Pruebas

- Componentes: validación de cada campo con los límites del contrato; el segundo paso del MFA; la cuenta atrás.
- MSW: cada `code` de la tabla produce su mensaje.
- Playwright contra la API real: registro → términos → login → crear un proyecto (comprueba que ya no hay
  `terms_required`) → activar MFA con un TOTP calculado en la prueba → volver a entrar con código → baja.
- Seguridad: `volver=https://evil.example` no redirige fuera; el formulario de login no guarda la contraseña en el
  historial ni en la URL (método POST); `autocomplete` correcto en cada campo.

## ✅ Criterio de aceptación

- Todos los `code` de cuentas tienen su mensaje y su prueba.
- El QR se ve una vez y no queda en memoria del cliente al salir del asistente.
- Activar MFA o cambiar la contraseña lleva al login; el flujo punta a punta pasa contra la API real.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Guardar la contraseña entre los dos pasos del login | Solo en el estado del componente, borrada al terminar, al cancelar o a los 2 min; nunca en almacenamiento, URL ni caché |
| Enumeración de usuarios desde la interfaz | Mismos mensajes que la API, sin pistas propias |

## Resultado (2026-11-29)

| Pantalla | Dónde |
|---|---|
| `/entrar` (con el paso del código si la cuenta tiene MFA; avisos por `motivo`: sesión, seguridad, contraseña, MFA) | `src/app/(publico)/entrar/` |
| `/registro` (límites de `RegisterIn`, medidor de fortaleza, entra solo al terminar) | `src/app/(publico)/registro/` |
| `/terminos` (texto de uso responsable de la interfaz, versión de `getTerms`, aceptar) | `src/app/(publico)/terminos/` |
| `/cuenta` (perfil con «miembro desde», email, contraseña, MFA, baja) y `/cuenta/mfa` (asistente con QR) | `src/app/(app)/cuenta/` |
| `/adios` tras la baja; `/` lleva a `/proyectos` o a `/entrar` | `src/app/adios/`, `src/app/page.tsx` |
| Guardas en el servidor: sesión, términos vigentes y admin (un analista ve 404 en `/admin`) | `src/server/guards.ts` |
| Cliente del contrato para Server Components, que pasa por el mismo BFF (solo lecturas) | `src/server/api.ts` |

Detalles de seguridad:

- Entre los dos pasos del login, la contraseña vive solo en el estado del componente y se borra al entrar, al
  cancelar o a los 2 minutos.
- El secreto TOTP y el QR solo existen en el estado del asistente (no en la caché de consultas). El QR se dibuja en
  el navegador como SVG de React (un `<rect>` por módulo): el secreto no sale del navegador y no hace falta HTML crudo.
- `volver` solo admite rutas propias relativas (`safeReturnPath`, con prueba unitaria: `https://…`, `//…`, `/\…`,
  `javascript:`, `/bff/…`, caracteres de control).
- `proxy.ts` pasa la ruta pedida al layout (`x-kotaro-path`) para que las guardas sepan a dónde volver.

**Pruebas**: 140 unitarias y 4 punta a punta contra el stack real (`npm run test:e2e:lab`, etiqueta `@lab`), con axe
en registro, términos, cuenta y el asistente del MFA. El TOTP se calcula en la prueba (`otpauth`) esperando un código
nuevo, porque la API no acepta uno repetido.

**Hallazgos de la fase**:

- La marca «(obligatorio)» forma parte del nombre accesible del campo: los lectores de pantalla la anuncian, que es lo
  que se quiere.
- El disco de la máquina se llenó a mitad de la fase (Docker y la caché de npm). Se liberó la caché de npm (14 GB) y la
  caché de construcción de Docker más dos imágenes viejas de Grafana (10,9 GB dentro de Docker); la imagen del frontend
  se volvió a construir porque la anterior se había quedado sin las rutas nuevas.
