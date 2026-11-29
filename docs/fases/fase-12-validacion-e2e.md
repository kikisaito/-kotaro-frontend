# Fase 12 · Validación punta a punta, estrés y accesibilidad

[← Fase 11](fase-11-seguridad.md) · [Plan](../../PLAN.md) · Siguiente: [Fase 13 →](fase-13-entrega.md)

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
