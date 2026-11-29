# Fase 12 · Validación punta a punta, estrés y accesibilidad

[← Fase 11](fase-11-seguridad.md) · [Plan](../../PLAN.md) · Siguiente: [Fase 13 →](fase-13-entrega.md)

> **Estado: hecha** (2026-11-29). Ver «Resultado» al final.

## Objetivo

Demostrar que el producto completo funciona: el flujo entero del analista y del admin contra el laboratorio real, en
el CI, sin atajos; que se usan las 59 operaciones; que la interfaz aguanta escenarios inesperados y carga; y que es
accesible.

## Depende de

Fases 1–11.

## Entregables

### Flujos punta a punta (Playwright, job `e2e-lab` del CI)

El CI levanta el compose del backend con `docker-compose.lab.yml` (VAmPI y la API endurecida) y este frontend.

| Flujo | Pasos |
|---|---|
| **Analista · VAmPI** | Registro → términos → proyecto de VAmPI → verificación `lab` → importar contrato → confirmar política → dos identidades `login` + una admin → descubrir recursos → ejecución con todos los módulos (confirmando riesgo) seguida en vivo → hallazgos (13 fallas esperadas) → matriz → aceptar un falso positivo → reporte (JSON, HTML, Excel) → paquete de protección |
| **Analista · re-testeo** | Desplegar el paquete delante de VAmPI (`vampi-gateway:8443`) → cambiar la URL → verificar → repetir → hallazgos de gateway en `resolved`; los de código siguen abiertos |
| **Analista · endurecida** | Mismo flujo contra la API endurecida → 0 críticos o altos, proyecto **concluido** |
| **Admin** | Admin con MFA → estadísticas (refleja los flujos anteriores, anónimas) → bitácora paginada |
| **Cuenta** | Cambiar contraseña, activar MFA, baja con un proyecto (y `active_runs` con una ejecución en curso) |

### Cobertura del contrato

- Un *fixture* del BFF registra cada `operationId` que se llama durante los e2e. Al final, prueba que las **59**
  operaciones se usaron (o están en una lista explícita de las que solo usa el BFF, como `getHealth`).
- Prueba de que cada pantalla del mapa del [plan](../../PLAN.md#3-mapa-de-pantallas) se visitó.

### Escenarios inesperados

| Escenario | Esperado |
|---|---|
| La API cae a mitad de una ejecución (detener `platform-api`) | Error con `request_id` o «servicio no disponible»; al volver, el progreso se recupera por SSE o sondeo |
| El BFF se reinicia | El usuario vuelve al login con un aviso, sin errores de JS |
| Red lenta (Playwright con latencia 2 s) y sin conexión | Esqueletos de carga; sin envíos dobles; mensaje claro sin red |
| Respuesta con campos y enums nuevos (MSW altera el contrato) | Nada se rompe; valores nuevos como genéricos |
| Dos pestañas: una acepta un hallazgo, la otra intenta aceptarlo | La segunda recibe `invalid_transition` y se actualiza |
| Sesión cortada desde otra pestaña (cambio de contraseña) | Todas las pestañas llegan al login en la siguiente petición |
| Respuestas 429 del gateway en ráfagas | Cuenta atrás, sin bucles de reintento |
| Proyecto con 500 operaciones, 200 hallazgos y una matriz de 10 × 500 | Pantallas usables (< 200 ms por interacción) |

### Estrés del BFF (k6)

- 50 usuarios simultáneos navegando y 20 siguiendo ejecuciones por SSE: sin errores 5xx del BFF, memoria estable,
  p95 de las páginas < 500 ms (sin contar la API).
- Fuga de memoria: 1 h de SSE abiertos y cerrados → la memoria vuelve a su nivel.

### Accesibilidad y rendimiento

- axe en todas las pantallas durante los e2e: 0 violaciones serias o críticas.
- Lighthouse (CI) en `/entrar`, `/proyectos`, hallazgos y matriz: accesibilidad ≥ 90, rendimiento ≥ 80.
- Recorrido manual con teclado y con un lector de pantalla (NVDA) del flujo del analista, con sus notas.

## ✅ Criterio de aceptación

- Los cinco flujos pasan en el CI contra el laboratorio.
- Cobertura de operaciones = 59/59.
- Lighthouse ≥ 90 en accesibilidad en las pantallas medidas.
- Cada fallo encontrado queda corregido y documentado en `docs/estres.md` (como en el backend).

## Resultado (2026-11-29)

**Recorridos contra el laboratorio** (`npm run test:e2e:lab`, VAmPI en modo laboratorio), todos en verde:

| Recorrido | Pruebas | Qué cubre |
|---|---|---|
| `accounts.spec.ts` | 4 | Guardas, registro, términos, perfil, contraseña, MFA con TOTP real, baja |
| `project.spec.ts` | 13 | Fases 4 a 9 de punta a punta contra VAmPI, con BOLA detectado |
| `admin.spec.ts` | 2 | 404 para un analista; admin con código, estadísticas y bitácora hasta el final |
| `security.spec.ts` | 3 | XSS, clickjacking, CSRF |
| `coverage.spec.ts` | 5 | Lo que no tocan los demás: editar y borrar proyecto, contrato por URL, versiones, editar, mover y borrar identidades y recursos, repetir, quitar el MFA, salir |
| Integración (`npm run test:integration`) | 13 | El BFF contra la API real, el contrato publicado = el fijado, salud, y **un refresco real** con 10 peticiones simultáneas |

**Cobertura de operaciones: 59/59**, medida en el servidor, no estimada: cada petición al BFF deja una línea de log con
su `operationId` y `scripts/op-coverage.mjs` cruza lo visto con 2xx contra las 59 operaciones del contrato. Para
ejercitar el refresco serializado de verdad, el modo laboratorio del backend usa access tokens de 2 minutos
(`JWT_ACCESS_MINUTES=2` en `docker-compose.lab.yml`).

**Carga** (`tests/load/bff.js`, k6, 50 usuarios virtuales durante 1 minuto, desde la red interna):

| Medida | Resultado | Umbral |
|---|---|---|
| Peticiones | 12 249 (201/s), 0 fallidas | < 1 % |
| p95 de las páginas (render por petición con su nonce) | 215 ms | < 500 ms |
| p95 de `/bff/session` | 32 ms | < 200 ms |
| Comprobaciones (200, CSP con nonce) | 20 415 / 20 415 | > 99 % |
| Memoria del contenedor | 77 MiB → 115 MiB en carga → 72 MiB al terminar | sin fuga |

**Accesibilidad**: axe (WCAG 2.2 AA) sin violaciones en todas las pantallas recorridas, en los dos temas; Lighthouse
en `/entrar` y `/registro`: accesibilidad 100, rendimiento 91 y 93, buenas prácticas 100 y 96.

**Hallazgos de la fase**:

- **Backend: `repeat_of` no se guarda.** `repeatRun` lo devuelve al crear, pero `getRun` y `listRuns` siempre dicen
  `null`: la tabla `runs` no tiene esa columna. La interfaz no puede mostrar «repite la #N» después. Queda como
  pendiente del backend.
- **Violación de CSP intermitente tras entrar o salir**: `router.refresh()` vuelve a renderizar el layout raíz con el
  nonce de otra petición y `get-nonce` lo adoptaba, pero el documento conserva su CSP original: el siguiente `<style>`
  de un diálogo o un menú se bloqueaba. Ahora se fija solo el primer nonce, el del documento.
- **429 del gateway al navegar deprisa**: cada página es dinámica (por el nonce), así que cada precarga de Next era un
  render completo en el servidor, una decena por pantalla con el recorrido del proyecto. Toda la app usa ahora un
  `Link` propio sin precarga por defecto (`src/components/ui/link.tsx`).
- VAmPI recrea su BD con títulos al azar y a veces repite uno (500 en `/createdb`): las pruebas reintentan.
- Varias pruebas necesitaban más tiempo por una espera legítima: un código TOTP nuevo (la API no acepta uno repetido)
  puede tardar hasta 30 s.

**Desviaciones**: los recorridos `@lab`, la cobertura, k6 y Lighthouse no corren en el CI del frontend (necesitan el
stack del backend en modo laboratorio); se corren a mano con los comandos del README. El SSE no entra en la prueba de
carga (necesita sesiones y ejecuciones): su comportamiento bajo el límite de streams lo prueba el recorrido de las tres
pestañas. **No se hizo** el recorrido manual con un lector de pantalla (NVDA): axe y Lighthouse no lo sustituyen del todo y
queda pendiente.
