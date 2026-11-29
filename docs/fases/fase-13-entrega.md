# Fase 13 · Entrega y operación

[← Fase 12](fase-12-validacion-e2e.md) · [Plan](../../PLAN.md)

## Objetivo

Dejar el frontend listo para usarse y operarse: imagen final endurecida, integrado en el compose del backend,
observado por el SIEM, documentado y con su reporte final.

## Depende de

Fase 12.

## Entregables

### Imagen y despliegue

- Imagen final con `node:24-alpine` (o *distroless*), usuario sin root, sistema de archivos de solo lectura (`/tmp` en
  `tmpfs`), `cap_drop: ALL`, `no-new-privileges`, límites de memoria y CPU, `HEALTHCHECK` contra una ruta de salud del
  BFF que comprueba también `getReady` de la API.
- Etiquetado por versión (`kotaro-web:1.0.0`) y sha del commit; SBOM (Syft) publicado como artefacto del CI.
- En el repo del backend: el servicio `platform-web` fijado a la versión, y el README principal actualizado
  («abre `https://localhost:9444/`»).

### Observabilidad

- Logs del BFF en JSON (como el backend): `request_id`, `operationId`, estado, duración, usuario (id), IP enmascarada;
  sin cuerpos ni secretos.
- Envío al SIEM existente (Vector → Loki) con etiqueta `source="web"`.
- Reglas de alerta nuevas: picos de `csrf_failed`, de 404 en la lista blanca del BFF (sondeo de rutas), de
  `session_expired` por reuso y de errores 5xx del BFF.
- Panel en Loki/Grafana o consultas guardadas para esos eventos.

### Operación

- `docs/operacion.md`: variables de entorno, rotar `SESSION_SECRET` (cierra todas las sesiones), actualizar el
  contrato (`contract:sync` → `contract:gen` → pruebas), qué pasa al reiniciar (sesiones en memoria), cómo escalar
  (cambiar `SessionStore`).
- Plan de respuesta a incidentes del frontend como anexo del backend: XSS reportado, dependencia comprometida, fuga de
  `SESSION_SECRET`.
- Respaldos: el frontend no guarda datos; documentarlo.

### Documentación final

- `README.md`: qué es, cómo levantarlo, cómo desarrollar (`npm run dev` contra la API del compose), cómo probar.
- `docs/reporte.md`: lo construido fase por fase, decisiones, métricas (cobertura de operaciones, pruebas, resultados
  de ZAP, Lighthouse, estrés) y limitaciones conocidas.
- Capturas de las pantallas principales en `docs/capturas/`.
- Guía de usuario corta (`docs/guia-usuario.md`) con el flujo del analista, escrita para alguien que nunca auditó una
  API.

## ✅ Criterio de aceptación

- `docker compose up` en una máquina limpia levanta la plataforma completa y el analista completa el flujo sin tocar
  la terminal.
- Los eventos del BFF aparecen en Loki y una alerta de prueba (sondeo de rutas) dispara en Alertmanager.
- Reporte final y guía de usuario escritos; CI de los dos repos en verde.
