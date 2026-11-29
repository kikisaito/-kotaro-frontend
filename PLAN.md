# Plan v1: frontend de Kotaro

> **Objetivo**: la interfaz web con la que un analista registra **su** API en Kotaro, prueba que es suya, la audita y
> se lleva los hallazgos, el reporte y el paquete de protección; y con la que un administrador ve las métricas
> anónimas y la bitácora. El backend está terminado (fases 0–12 de
> [`kotaro/PLAN-plataforma.md`](https://github.com/kikisaito/kotaro/blob/main/PLAN-plataforma.md)); este repositorio
> es la fase 13.
>
> **El contrato manda**: [`plataforma/app/openapi.yaml`](https://github.com/kikisaito/kotaro/blob/main/plataforma/app/openapi.yaml)
> (OpenAPI 3.1, 59 operaciones, también en `GET /openapi.yaml` de la API en marcha). La guía de uso es
> [`docs/plataforma/frontend.md`](https://github.com/kikisaito/kotaro/blob/main/docs/plataforma/frontend.md).
> Los tipos y el cliente se **generan** del contrato; nada se escribe a mano.

## 1. Decisiones de alcance (2026-11-29)

| # | Decisión | Elegida | Consecuencia |
|---|---|---|---|
| F1 | Repositorio | **Propio** (`kotaro-frontend`), separado del backend | El contrato se trae fijado por versión (sha256) desde el backend; el CI falla si el contrato cambió y los tipos no se regeneraron |
| F2 | Stack | **Next.js (App Router) + TypeScript estricto** | Un solo proyecto sirve las pantallas y el **BFF** (route handlers), como recomienda la guía. React en el cliente |
| F3 | Sesión | **BFF con sesión en el servidor**: el navegador solo tiene una cookie opaca `HttpOnly; Secure; SameSite=Strict` | El access y el refresh token **nunca llegan al navegador**. El BFF serializa los refrescos por sesión (un reuso de refresh token cierra todas las sesiones de la cuenta) |
| F4 | Cómo se llama a la API | **Todo pasa por el BFF** (`/bff/*`) | Sin CORS en la API (`PLATFORM_CORS_ORIGINS` vacío). El BFF solo reenvía operaciones del contrato (lista blanca por `operationId`) |
| F5 | Datos en el cliente | **TanStack Query** + cliente generado (`openapi-typescript` + `openapi-fetch`) | Caché, reintentos y invalidación declarativos; los errores RFC 9457 se tratan en un único lugar, por `code` |
| F6 | Estilo | **Tailwind CSS + componentes propios accesibles** (primitivas de Radix) | Sin estilos en línea ni `unsafe-inline`: CSP estricta con nonce |
| F7 | Idioma | **Español** primero, textos en catálogos (`next-intl`) | Añadir inglés después es traducir, no reescribir |
| F8 | Pruebas | **Vitest + Testing Library** (unidad y componentes), **MSW** (API simulada desde el contrato), **Playwright** (punta a punta contra el laboratorio) | Cada fase entra con sus pruebas y el CI en verde |

**Fuera de alcance (v1)**: aplicación móvil; modo sin conexión; varios usuarios por proyecto (el backend no lo
tiene); inglés (solo la estructura); despliegue en la nube; notificaciones por correo.

## 2. Arquitectura

```
 Navegador ──▶ gateway de la plataforma, server :9444 (nuevo; el de la API sigue en :9443)
  cookie opaca     │  TLS, límites por IP, HSTS, X-Forwarded-For = IP real
                   ▼  red interna "platformweb"
              platform-web: Next.js :3000
                ├─ pantallas (React)
                └─ BFF /bff/*  ── sesión en el servidor (id → tokens), lista blanca de operationId,
                       │          relevo de SSE y de binarios, X-Forwarded-For = la IP que dio el gateway
                       ▼  red interna "platformapi" (solo web y API: el frontend no ve la BD)
                   platform-api:8000
 El navegador nunca ve un JWT ni un refresh token.
```

- **Pantallas**: React Server Components para la carga inicial; componentes de cliente donde hay interacción.
- **BFF** (`src/server/`): sesión, refresco serializado, reenvío de operaciones del contrato, relevo del SSE
  (`EventSource` no admite `Authorization`), relevo de descargas sin leerlas ni guardarlas, cabeceras de seguridad.
- **La IP real del usuario importa**: la API limita el login a 5 intentos por minuto **por IP** y registra la IP en
  la bitácora; confía en un solo salto (`ProxyFix(x_for=1)`). Si el BFF no reenvía la IP que le dio el gateway, todos
  los usuarios compartirían la IP del BFF y uno bloquearía a todos. La fase 0 ajusta el gateway y la fase 1 lo prueba.
- **Mismo origen**: sin CORS, cookies `SameSite=Strict`, y protección CSRF por cabecera propia + comprobación de
  `Origin` en cada petición que cambia algo.
- **Por qué `:9444` y no la raíz de `:9443`** (decidido en la fase 0, ADR-002): el contrato publica
  `servers: https://localhost:9443` y las herramientas del backend (Schemathesis, `validate-lab.py`,
  `contract-client.py`, el CI) usan la API en la raíz de `:9443`. Moverla las rompería todas. El frontend tiene su
  propio `server` en el mismo gateway; en un despliegue real `:9443` puede dejar de publicarse, porque el único
  cliente de la API es el BFF.
- **Cambios en el backend** (repo `kotaro`, fase 0): `server` `:9444` en `nginx/platform.conf` (con los 6 MB para
  subir contratos y el SSE sin buffer en las rutas del BFF), servicio `platform-web` en el perfil `web` del compose y
  las redes `platformweb` y `platformapi`.

## 3. Mapa de pantallas

| Ruta | Pantalla | Operaciones | Fase |
|---|---|---|---|
| `/registro`, `/entrar`, `/terminos` | Registro, login (con MFA), términos | `register`, `login`, `getTerms`, `acceptTerms` | 3 |
| `/cuenta` | Perfil, contraseña, MFA, baja | `getMe`, `updateMe`, `changePassword`, `setupMfa`, `activateMfa`, `disableMfa`, `deleteAccount` | 3 |
| `/proyectos` | Lista y alta | `listProjects`, `createProject` | 4 |
| `/proyectos/[id]` | Resumen del proyecto | `getProject`, `updateProject`, `deleteProject` | 4 |
| `/proyectos/[id]/verificacion` | Verificación de propiedad | `getVerification`, `checkVerification` | 4 |
| `/proyectos/[id]/contrato` | Contratos, versiones y diferencias | `importContract`, `importContractFromUrl`, `listContracts`, `getContractVersion`, `getContractDocument` | 5 |
| `/proyectos/[id]/politica` | Política por operación | `listOperations`, `updateOperations`, `updateOperation` | 5 |
| `/proyectos/[id]/identidades` | Identidades y recursos | `listIdentities`, `createIdentity`, `updateIdentity`, `deleteIdentity`, `testIdentity`, `listResources`, `createResource`, `updateResource`, `deleteResource`, `discoverResources` | 6 |
| `/proyectos/[id]/ejecuciones` | Lanzar, progreso en vivo, historial | `listRuns`, `createRun`, `getRun`, `streamRunEvents`, `cancelRun`, `repeatRun` | 7 |
| `/proyectos/[id]/hallazgos` | Lista, detalle, aceptar, matriz | `listFindings`, `getFinding`, `acceptFinding`, `revertFinding`, `exportFindings`, `getRunMatrix` | 8 |
| `/proyectos/[id]/ejecuciones/[n]/reporte` | Reporte y paquete de protección | `getRunReport`, `createProtectionPackage`, `listProtectionPackages` | 9 |
| `/admin` | Estadísticas y bitácora | `getAdminStats`, `listAuditLog` | 10 |

`getHealth`, `getReady`, `getContract` y `getContractJson` los usa el BFF (salud y comprobación del contrato), no
una pantalla. **Las 59 operaciones quedan cubiertas**; la fase 12 lo comprueba automáticamente.

## 4. Fases

Cada fase tiene su plan en [`docs/fases/`](docs/fases/) y termina con sus pruebas en verde, el CI en verde y su
commit. ✅ = criterio de aceptación.

| Fase | Contenido | ✅ |
|---|---|---|
| ~~[**0. Decisiones y esqueleto**](docs/fases/fase-00-decisiones-y-esqueleto.md)~~ ✅ | ADRs 001–006, Next.js 16 con TypeScript estricto, ESLint con las reglas de seguridad, CSP con nonce, Dockerfile, CI de 6 jobs, servicio `platform-web` detrás del gateway en `:9444` | **Hecho**: `https://localhost:9444/` muestra el estado de la API por la red interna; todo `<script>` con el nonce de su petición, sin `unsafe-*`; el contenedor sin root, de solo lectura, sin acceso a la BD ni a internet; Trivy sin altas ni críticas |
| ~~[**1. Contrato y BFF**](docs/fases/fase-01-contrato-y-bff.md)~~ ✅ | Tipos y cliente generados, lista blanca de operaciones, sesión en el servidor, refresco serializado, errores RFC 9457, CSRF, límites y `Retry-After` | **Hecho**: 50 peticiones con el access vencido = 1 `refreshTokens`; ninguna respuesta de una corrida real contiene un token; 5 logins fallidos frenan solo a su IP; la integración encontró el `X-Request-ID` duplicado por el gateway |
| ~~[**2. Sistema de diseño y estructura**](docs/fases/fase-02-sistema-de-diseno.md)~~ ✅ | Tokens, tema claro/oscuro, componentes accesibles, layout, navegación, estados de carga/vacío/error, catálogo de textos | **Hecho**: 0 violaciones de axe (WCAG 2.2 AA) en los dos temas, en el CI; contraste AA de todos los tokens comprobado por prueba; las pestañas y avisos de Radix escribían `style` en el HTML y la CSP los bloqueaba: reemplazados |
| ~~[**3. Cuentas**](docs/fases/fase-03-cuentas.md)~~ ✅ | Registro, términos, login con MFA, perfil, contraseña, MFA con QR, baja, cierre de sesión | **Hecho**: e2e contra el stack real (registro → términos → perfil → contraseña → MFA con un TOTP real → baja); el QR se dibuja en el navegador y no queda al volver atrás; sin redirecciones abiertas |
| ~~[**4. Proyectos y verificación**](docs/fases/fase-04-proyectos-y-verificacion.md)~~ ✅ | Lista con resumen, alta, edición (aviso de re-verificación), borrado con confirmación, verificación por archivo, DNS y laboratorio | **Hecho**: proyecto de VAmPI creado y verificado (método `lab`) desde la interfaz en el e2e; ayuda para cada `reason` sacada del código del backend; aviso de re-verificación antes de guardar otro host |
| ~~[**5. Contrato y política**](docs/fases/fase-05-contrato-y-politica.md)~~ ✅ | Importar (archivo, pegar, URL), versiones, diferencias, avisos, política una a una y en bloque | **Hecho**: contrato de VAmPI importado por archivo y las 14 operaciones confirmadas en bloque desde la interfaz; un YAML con anclas se rechaza explicando por qué. Encontró que el gateway frenaba el GET de las versiones con el cupo de subida (corregido en `:9443` y `:9444`) |
| ~~[**6. Identidades y recursos**](docs/fases/fase-06-identidades-y-recursos.md)~~ ✅ | Identidades de los 4 tipos, probar credencial, recursos manuales, descubrimiento con ambiguos | **Hecho**: tres identidades de VAmPI con login automático (dos con su libro como recurso, una admin), probadas contra VAmPI; la contraseña no aparece en la página ni al editar. Los diálogos de Radix inyectaban un `<style>` sin nonce: corregido con `get-nonce` |
| ~~[**7. Ejecuciones y progreso en vivo**](docs/fases/fase-07-ejecuciones.md)~~ ✅ | Lanzar con módulos y límites, confirmación de riesgo, SSE por el BFF con reconexión y respaldo por sondeo, cancelar, repetir, recursos sin borrar | **Hecho**: en el e2e, una ejecución contra VAmPI se sigue hasta «Completada»; con 3 pestañas, las dos primeras van en vivo (SSE por el BFF) y la tercera recibe `too_many_streams` y sondea sin error; cancelar llega a las tres |
| ~~[**8. Hallazgos y matriz**](docs/fases/fase-08-hallazgos-y-matriz.md)~~ ✅ | Lista con filtros en la URL, agrupación por `finding_type`, detalle con recomendación y evidencia, aceptar/revertir, matriz, exportar | **Hecho**: hallazgos de VAmPI (con BOLA) agrupados por `finding_type` + `rule`, filtros en la URL, aceptar como falso positivo y revertir, matriz con el detalle de una celda, Excel; la evidencia siempre como texto |
| ~~[**9. Reportes y paquete de protección**](docs/fases/fase-09-reportes-y-proteccion.md)~~ ✅ | Reporte JSON en pantalla, HTML en iframe *sandbox*, Excel, paquete `.zip` con su sha256, historial de paquetes | **Hecho**: reporte en pantalla; el HTML se abre aparte con la CSP de la API y sin scripts; el paquete se descarga y su sha256, calculado en el navegador, coincide con `X-Package-SHA256` |
| ~~[**10. Administración**](docs/fases/fase-10-administracion.md)~~ ✅ | Panel con métricas anónimas y gráficas, bitácora paginada por cursor con filtros, guardas de rol y MFA | **Hecho**: un analista recibe 404 en `/admin`; un admin con MFA y código ve las estadísticas (gráficas SVG propias, compatibles con la CSP, con su tabla) y pagina la bitácora por cursor hasta el final; sin MFA o sin sesión con código, una pantalla que explica qué hacer |
| ~~[**11. Seguridad del frontend**](docs/fases/fase-11-seguridad.md)~~ ✅ | STRIDE del frontend y el BFF, CSP sin `unsafe-*`, cabeceras, ZAP y Nuclei contra el frontend, Semgrep, revisión de XSS y de la sesión | **Hecho**: STRIDE con 19 amenazas enlazadas a su prueba; cinco cargas XSS en proyecto, contrato e identidad se ven como texto; sin enmarcado; CSRF; Semgrep 0; bundle limpio; ZAP sin alertas medias o altas sin justificar (encontró la contraseña en la URL si el registro se enviaba antes de cargar el JS: corregido) |
| ~~[**12. Validación punta a punta, estrés y accesibilidad**](docs/fases/fase-12-validacion-e2e.md)~~ ✅ | Playwright contra el laboratorio (flujo completo del analista y del admin), cobertura de las 59 operaciones, escenarios inesperados, rendimiento y accesibilidad | **Hecho**: 27 pruebas `@lab` en seis recorridos contra VAmPI y 13 de integración (con un refresco real de 10 peticiones simultáneas); **59/59 operaciones** con respuesta 2xx medidas en el log del BFF; k6 con 50 usuarios: 0 fallos, p95 de 215 ms; Lighthouse 100 en accesibilidad. Encontró que el backend no guarda `repeat_of` |
| ~~[**13. Entrega y operación**](docs/fases/fase-13-entrega.md)~~ ✅ | Imagen endurecida, integración final en el compose, monitoreo (logs al SIEM), README de operación, reporte final | **Hecho**: v1.0.0, imagen etiquetada con SBOM en el CI; salud a través de `getReady`; log del BFF en Loki y 4 alertas (probada `SondeoDelBFF` en Alertmanager); operación, guía de usuario, capturas y reporte final |

## 5. Reglas que se aplican en todas las fases

| Regla | De dónde |
|---|---|
| Decidir por `code`, nunca por `title`; mostrar `request_id` en todo error | Guía §1 |
| Ignorar campos desconocidos y tratar un valor nuevo de un enum como genérico (nunca romper la pantalla) | Guía §1, lección D2 de hindama |
| Respetar `Retry-After`; nunca reintentar en bucle | Guía §1 |
| Ningún token en el navegador (ni `localStorage`, ni `sessionStorage`, ni JS) | Guía §2, F3 |
| Nada de `dangerouslySetInnerHTML`; el HTML del reporte solo en un iframe *sandbox* | Fase 11 |
| Los textos de la API (títulos, evidencia, nombres) son datos no confiables | Fase 11 |
| Accesibilidad AA y teclado en cada pantalla nueva, no al final | Fase 2 |
| Cada pantalla tiene sus cuatro estados: cargando, vacío, error y con datos | Fase 2 |

## 6. Riesgos

| Riesgo | Mitigación |
|---|---|
| Que dos pestañas refresquen a la vez y el reuso cierre todas las sesiones | Refresco en el BFF con un candado por sesión y la respuesta compartida (fase 1), con prueba de concurrencia |
| Que el contrato cambie y el frontend no se entere | Contrato fijado por sha256, tipos generados en el CI y prueba que compara con `GET /openapi.yaml` (fase 1) |
| XSS por datos del usuario o de las APIs auditadas (títulos, evidencia, nombres de operaciones) | Escapado por defecto de React, CSP con nonce, prueba de cargas maliciosas (fase 11) |
| Que el BFF se convierta en un proxy abierto | Lista blanca por `operationId` y método, sin reenviar cabeceras del navegador salvo las necesarias (fase 1) |
| SSE que agota los 2 streams por usuario | Un stream por pestaña visible, cierre al salir, respaldo por sondeo cada 2–3 s (fase 7) |
| Alcance demasiado grande | Si hay que recortar: gráficas del admin (fase 10), Excel (fase 9) y descubrimiento de recursos (fase 6) |

## 7. Decisiones pendientes (con su valor por defecto)

| Decisión | Por defecto | Cuándo |
|---|---|---|
| ~~Dónde vive la sesión del BFF~~ | En memoria del proceso (una instancia), detrás de la interfaz `SessionStore` | Decidido en la fase 1 |
| Librería de gráficas del admin | Recharts | Fase 10 |
| Gestor de paquetes | npm (el de la máquina) | Fase 0 |
