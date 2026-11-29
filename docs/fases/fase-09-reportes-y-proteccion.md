# Fase 9 · Reportes y paquete de protección

[← Fase 8](fase-08-hallazgos-y-matriz.md) · [Plan](../../PLAN.md) · Siguiente: [Fase 10 →](fase-10-administracion.md)

## Objetivo

Que el analista se lleve el resultado: un reporte para leer en pantalla, imprimir o pasar a Excel, y el paquete de
protección (gateway y SIEM) listo para desplegar, sabiendo qué cubre, qué no y cómo comprobar que funciona.

## Depende de

Fase 8.

## Operaciones del contrato

`getRunReport` (`format=json|html|xlsx`), `createProtectionPackage`, `listProtectionPackages`.

## Pantallas

| Ruta | Contenido |
|---|---|
| `/proyectos/[id]/ejecuciones/[n]/reporte` | Reporte JSON dibujado en la app: resumen (detectados, nuevos, resueltos en esta ejecución, mitigables en el gateway vs. correcciones de código), por severidad, cobertura (`pass` / `fail` / `skipped` / `error`), hallazgos con su recomendación y marca «nuevo en esta ejecución», resueltos. Botones: versión imprimible (HTML), Excel |
| `/proyectos/[id]/proteccion` | Generar el paquete de una ejecución **completada**; historial (`listProtectionPackages`: ejecución, mitigaciones, hallazgos, versión de plantilla, sha256, fecha). Guía de despliegue y de comprobación |

## Comportamientos

- **HTML imprimible**: el BFF lo releva tal cual (con su CSP). Se abre en una **pestaña nueva** a través del BFF o en
  un `<iframe sandbox>` **sin** `allow-scripts` ni `allow-same-origin`, nunca insertado en el DOM de la app.
- **Excel y zip**: descarga por el BFF como *stream* (sin leerlo ni guardarlo), con el nombre de `Content-Disposition`
  saneado.
- **Paquete**: mostrar el `X-Package-SHA256` tras la descarga y explicar que la misma ejecución da siempre el mismo
  hash (determinista). Los falsos positivos aceptados no cuentan: avisarlo.
- **Qué cubre y qué no**: lista de hallazgos mitigables por el gateway vs. los que se corrigen en el código, con el
  mismo criterio que el `LEEME.md` del paquete.
- **Comprobar el paquete** (asistente): 1) desplegar con `docker compose up`, 2) cambiar la URL del proyecto a la del
  gateway (aviso de re-verificación), 3) verificar, 4) repetir la ejecución, 5) ver los hallazgos de gateway en
  `resolved`. Cada paso enlaza a su pantalla.
- Errores: `409 run_not_finished` (reporte de una ejecución en curso: esperar), `409 run_not_completed` (paquete de
  una cancelada o fallida), `package_invalid_target`.

## Pruebas

- MSW: reporte con y sin hallazgos; ejecución cancelada (sin paquete); un `gateway_mitigation` desconocido.
- BFF: la descarga de un zip de varios MB no aumenta la memoria del proceso de forma proporcional (relevo en
  *stream*); `Content-Disposition` con `../` o comillas se sanea.
- Playwright contra el laboratorio: reporte de VAmPI en pantalla; abrir el HTML (en el iframe *sandbox* no hay scripts
  y `window.parent` no es accesible); descargar el Excel y el zip; el sha256 calculado del archivo descargado = el de
  la cabecera = el del historial.

## ✅ Criterio de aceptación

- El sha256 del paquete descargado coincide con `X-Package-SHA256` y con el historial.
- El reporte HTML no ejecuta nada dentro de la app.
- El asistente de comprobación lleva de punta a punta a ver los hallazgos de gateway resueltos (probado una vez a mano
  con `vampi-gateway:8443` del laboratorio).
