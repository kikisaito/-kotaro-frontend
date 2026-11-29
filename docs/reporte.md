# Reporte final · frontend de Kotaro v1.0.0

2026-11-29. Fases 0 a 13 del [plan](../PLAN.md), cada una con su documento en [`fases/`](fases/) y su commit.

## Qué es

La interfaz web de la plataforma de auditoría de Kotaro. Con ella, un analista registra su API, demuestra que es
suya, sube su contrato OpenAPI, confirma quién puede hacer qué, da cuentas de prueba, la audita siguiendo el progreso
en vivo, lee los hallazgos con su recomendación y se lleva el reporte y un paquete de protección (gateway y SIEM). Un
administrador ve métricas anónimas y la bitácora.

## Arquitectura

```
navegador ──▶ gateway :9444 ──▶ platform-web (Next.js 16: pantallas + BFF) ──▶ platform-api (red interna)
 cookie opaca   TLS, límites,      sesión en memoria, lista blanca del contrato,
                IP real            refresco serializado, relevo de SSE y binarios, log al SIEM
```

| Decisión | ADR |
|---|---|
| Repositorio propio; contrato fijado por sha256, tipos y lista blanca generados | 001, 004 |
| Next.js como pantallas y BFF; el frontend en `:9444`, la API por la red interna | 002 |
| Sesión en el servidor: el navegador nunca ve un token | 003 |
| CSP con nonce por petición, sin `unsafe-*` | 005 |
| Pruebas en capas: unidad, BFF con API falsa, integración, navegador, laboratorio | 006 |

## Fases

| Fase | Resultado |
|---|---|
| 0 · Esqueleto | Next.js 16, CSP con nonce, CI de 6 jobs, servicio en el compose detrás del gateway |
| 1 · Contrato y BFF | 50 peticiones simultáneas = 1 refresco; ningún token al navegador; IP real por usuario |
| 2 · Sistema de diseño | «Cuaderno de inspección»: contraste AA comprobado por prueba, axe sin violaciones |
| 3 · Cuentas | Registro, términos, MFA con QR dibujado en el navegador, baja; sin redirecciones abiertas |
| 4 · Proyectos | Verificación por archivo, DNS o laboratorio con ayuda por cada motivo de fallo |
| 5 · Contrato y política | VAmPI importado y sus 14 operaciones confirmadas desde la interfaz |
| 6 · Identidades | Cuatro tipos de credencial que no vuelven a la pantalla; prueba, descubrimiento, recursos |
| 7 · Ejecuciones | Progreso en vivo por SSE con sondeo de respaldo (probado con tres pestañas) |
| 8 · Hallazgos | Filtros en la URL, agrupación por tipo, aceptar y revertir, matriz identidad × operación |
| 9 · Reportes | HTML con su propia CSP aparte, Excel, paquete con sha256 comprobado en el navegador |
| 10 · Administración | Estadísticas anónimas (gráficas SVG compatibles con la CSP) y bitácora por cursor |
| 11 · Seguridad | STRIDE de 19 amenazas con su prueba; XSS, CSRF, clickjacking; Semgrep, ZAP, Trivy |
| 12 · Validación | Recorridos completos contra el laboratorio, cobertura de operaciones medida en el log, carga |
| 13 · Entrega | Imagen versionada con SBOM, log al SIEM con 4 alertas, operación y guía de usuario |

## Métricas

| Qué | Resultado |
|---|---|
| Pruebas unitarias (Vitest) | 164 |
| Integración contra la API real | 13 (incluido un refresco real con 10 peticiones simultáneas) |
| Navegador sin backend (catálogo, axe, CSP) | 6 |
| Navegador contra el laboratorio (`@lab`) | 27 en seis recorridos |
| Cobertura de las 59 operaciones del contrato | **59/59** con respuesta 2xx, medida en el log del BFF |
| Carga (k6, 50 usuarios, 1 min) | 12 249 peticiones, 0 fallos, p95 215 ms en páginas, sin fuga de memoria |
| Lighthouse (`/entrar`, `/registro`) | Accesibilidad 100 · rendimiento 91 y 93 |
| axe (WCAG 2.2 AA) | 0 violaciones en todas las pantallas recorridas, en los dos temas |
| Semgrep | 0 hallazgos |
| ZAP baseline | 0 alertas medias o altas sin justificar |
| Trivy (imagen y Dockerfile), `npm audit` | 0 altas o críticas |

## Fallos encontrados por las pruebas (y corregidos)

| Fase | Qué | Dónde se corrigió |
|---|---|---|
| 0 | `/_not-found` salía estática, sin nonce: la CSP habría bloqueado sus scripts | Render por petición en el layout |
| 0 | El plan ponía el frontend en la raíz de `:9443`: rompía el contrato y las herramientas del backend | `:9444` |
| 1 | `X-Request-ID` duplicado en las respuestas del frontend | Gateway del backend |
| 2 | Pestañas y avisos de Radix escribían `style` en el HTML; la CSP los bloqueaba | Componentes propios |
| 4 | En modo laboratorio, la API quedaba fuera de la red del frontend | `docker-compose.lab.yml` del backend |
| 5 | El gateway frenaba el **listado** de versiones con el cupo de **subida** de contratos (429) | Zona `upload` solo para POST, en `:9443` y `:9444` |
| 6 | Los diálogos de Radix inyectaban un `<style>` sin nonce | `get-nonce` |
| 11 | ZAP: el registro, enviado antes de cargar el JS, ponía la **contraseña en la URL** | `method="post"` en todos los formularios |
| 12 | Tras `router.refresh()`, el `<style>` de diálogos y menús llevaba otro nonce: la CSP lo bloqueaba | Solo el nonce del documento |
| 12 | Las precargas de Next (un render completo cada una) hacían que el gateway respondiera 429 | `Link` sin precarga por defecto |
| 11 | ZAP: la raíz redirigía con el HTML entero | Redirección en `proxy.ts` |
| 13 | Vector descartaba el log por syslog sin fecha: no llegaba a Loki | RFC 5424 |

## Pendiente o fuera de alcance

- **Backend: `repeat_of` no se guarda.** `repeatRun` lo devuelve al crear, pero `getRun` y `listRuns` siempre dicen
  `null` (la tabla `runs` no tiene la columna). La interfaz no puede mostrar «repite la #N» después de crearla.
- **Sesiones en memoria y una sola instancia** (ADR-003): un reinicio cierra las sesiones.
- **El asistente del paquete de protección** (desplegarlo delante de VAmPI y ver los hallazgos de gateway resueltos)
  no se recorrió de punta a punta desde la interfaz; el backend lo validó en su fase 10.
- **Recorrido manual con un lector de pantalla** (NVDA): no se hizo; axe y Lighthouse no lo sustituyen del todo.
- **Inglés**: solo la estructura (catálogos en `src/i18n/`).
- **ZAP y los recorridos `@lab` no corren en el CI** del frontend: necesitan el stack del backend en modo laboratorio.
