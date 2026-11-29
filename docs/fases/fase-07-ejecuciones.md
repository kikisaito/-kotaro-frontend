# Fase 7 · Ejecuciones y progreso en vivo

[← Fase 6](fase-06-identidades-y-recursos.md) · [Plan](../../PLAN.md) · Siguiente: [Fase 8 →](fase-08-hallazgos-y-matriz.md)

## Objetivo

Que el analista lance una auditoría con los módulos y límites que quiera, confirme conscientemente los módulos de
riesgo, la siga en vivo, la cancele o la repita, y sepa qué recursos quedaron sin borrar.

## Depende de

Fases 1 (BFF), 5 y 6.

## Operaciones del contrato

`listRuns`, `createRun`, `getRun`, `streamRunEvents`, `cancelRun`, `repeatRun`.

## Pantallas

| Ruta | Contenido |
|---|---|
| `/proyectos/[id]/ejecuciones` | Historial: número, estado, `end_reason`, módulos, peticiones, duración, «repetición de #n». Botón «Nueva ejecución» (desactivado con motivo si el proyecto no está verificado, no hay operaciones confirmadas o hay una activa) |
| `/proyectos/[id]/ejecuciones/nueva` | Módulos de `available_modules` con su descripción, el riesgo OWASP que cubren y lo que necesitan (identidades, política); los `risky` marcados. Límites: `rps` (0,5–20, por defecto 5), `max_requests` (≤ 5 000, 1 000), `max_minutes` (≤ 30, 15). Confirmación de riesgo |
| `/proyectos/[id]/ejecuciones/[n]` | Estado en vivo: barra (`progress.percent`), módulo actual, celdas evaluadas/planeadas, peticiones enviadas, tiempo; botones cancelar y repetir; al terminar, enlaces a hallazgos, matriz y reporte. `created_resources`: pendientes, borrados, fallidos y la lista `failed_items` para borrarlos a mano |

## Progreso en vivo

- **Relevo SSE en el BFF** (`/bff/projects/{id}/runs/{n}/events`): abre `streamRunEvents` con el token de la sesión y
  retransmite los eventos sin tocarlos (`progress`, `end`, `reconnect`), con `Cache-Control: no-store`,
  `X-Accel-Buffering: no` y cierre al cerrarse el navegador. Si el token vence durante el stream, el siguiente
  `reconnect` (≤ 5 min) abre otro con el token refrescado.
- **Cliente** (`useRunProgress`):
  - `EventSource` al entrar en la pantalla de una ejecución activa; cierra en `end`, al salir de la pantalla y cuando
    la pestaña se oculta (`visibilitychange`), y reabre al volver.
  - `reconnect` → cerrar y reabrir.
  - `429 too_many_streams` o error del stream → **sondeo** con `getRun` cada 2–3 s (con `Retry-After` si llega), y
    vuelta al SSE cuando se pueda.
  - Cada evento actualiza la caché de TanStack Query de `getRun`, así las demás vistas ven el mismo estado.
- Un estado o `end_reason` desconocido se muestra como genérico.

## Comportamientos

| Situación | Respuesta | Interfaz |
|---|---|---|
| Módulo de riesgo sin confirmar | `422 risk_confirmation_required` | No debería pasar: la casilla «Entiendo que estos módulos pueden escribir o cargar mi API» es obligatoria al elegir uno `risky`, y la confirmación **no** se recuerda entre ejecuciones |
| Otra ejecución activa | `409 run_active` | Enlace a la activa |
| Sin verificar | `409 project_not_verified` | Enlace a la verificación |
| Módulos desconocidos | `422 unknown_modules` + `available` | Recargar la lista de módulos |
| Cancelar | 200 `Run` con `cancel_requested` | «Cancelando…» hasta el `end` (en cola es inmediato; en curso, en la siguiente petición) |
| Re-verificación fallida al empezar | `cancelled` + `verification_invalid` | Explicación y enlace a verificar de nuevo |
| Terminada | `end` | Resumen y enlaces; refrescar los hallazgos y el resumen del proyecto |
| Fallida | `failed` + `worker_lost` / `lost_in_queue` / `error` | Explicación y botón repetir |
| Escáneres no configurados | La ejecución los omite | Aviso en la pantalla de nueva ejecución si el backend no los ofrece |

- Cálculo orientativo en la pantalla de nueva ejecución: «a 5 rps, 1 000 peticiones tardan unos 3 min 20 s».
- Aviso: `resource_consumption` corre al final y puede activar el límite de la API.

## Pruebas

- Unidad de `useRunProgress` con un `EventSource` simulado: `progress`, `end`, `reconnect`, error → sondeo,
  `too_many_streams` → sondeo y vuelta, pestaña oculta → cierra.
- BFF: el relevo no almacena eventos en memoria (prueba con un stream largo); se cierra la conexión con la API cuando
  el navegador se va.
- Playwright contra el laboratorio: ejecución con `configuration` + `authentication` + `object_access` en VAmPI seguida
  en vivo hasta `completed`; cancelar una en curso; repetir; abrir 3 pestañas de la misma ejecución → la tercera cae
  a sondeo y todas llegan al mismo estado final.

## ✅ Criterio de aceptación

- Una ejecución completa contra VAmPI se sigue en vivo hasta el final.
- Con 3 pestañas, la tercera cae a sondeo sin error visible y ninguna se queda colgada.
- Los módulos `risky` no se pueden lanzar sin la confirmación explícita de esa ejecución.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| El gateway o Next almacenan el SSE en un búfer | `proxy_buffering off` en la ruta (fase 0) y `X-Accel-Buffering: no`; prueba de latencia del primer evento |
| Conexiones colgadas que agotan el límite de streams | Cierre al ocultar la pestaña, `AbortController` en el BFF ligado a la petición del navegador |
