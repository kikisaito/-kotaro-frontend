# Fase 2 · Sistema de diseño y estructura

[← Fase 1](fase-01-contrato-y-bff.md) · [Plan](../../PLAN.md) · Siguiente: [Fase 3 →](fase-03-cuentas.md)

## Objetivo

Tener los componentes, el layout y los patrones de estado con los que se construyen todas las pantallas, para que cada
fase siguiente sea solo «conectar datos». Accesible desde el principio.

## Depende de

Fase 0 (puede avanzar en paralelo a la fase 1).

## Entregables

### Fundamentos

- **Tokens** en CSS (`:root` y `[data-theme="dark"]`): colores semánticos (fondo, superficie, texto, borde, acento,
  éxito, aviso, peligro), tipografía, espaciado, radios, sombras.
- **Colores de severidad y estado** únicos para toda la app, con contraste AA y siempre acompañados de texto o icono
  (nunca solo color):

  | Severidad | `critical` · `high` · `medium` · `low` · `info` |
  |---|---|
  | Estado de hallazgo | `new` · `persistent` · `regression` · `resolved` · `accepted` |
  | Estado de ejecución | `queued` · `running` · `completed` · `cancelled` · `failed` |
  | Veredicto de celda | `pass` · `fail` · `skipped` · `error` |

  Un valor desconocido de cualquiera de estos enums se pinta como «otro» en gris (regla D2).
- Tema claro/oscuro según el sistema, con selector manual (preferencia guardada en una cookie no sensible).
- Fuente del sistema o una sola fuente variable alojada en el propio frontend (la CSP no permite CDNs).

### Componentes (`src/components/ui/`)

Botón, enlace, campo de texto, área de texto, selector, casillas, interruptor, grupo de opciones, formulario con
errores por campo (`errors[].field` del 422), diálogo, diálogo de confirmación peligrosa (escribir el nombre para
confirmar), menú, pestañas, tabla con orden y paginación, insignias (severidad, estado), barra de progreso, toast,
tarjeta, vacío, esqueleto de carga, bloque de código (copiar al portapapeles), descarga, tooltip.

Sobre primitivas de Radix (foco, teclado y ARIA resueltos); estilos con Tailwind.

### Patrones

- **Cuatro estados** por pantalla: `Loading`, `Empty`, `Error` (con `title` traducido por `code`, el `request_id` copiable
  y «Reintentar» si aplica) y `Data`.
- **Errores**: `src/lib/errors/messages.ts` con un mensaje en español por cada `code` del contrato (los 52 de la guía
  §8, más `too_many_streams` del SSE) y por los propios del BFF (`csrf_failed`, `session_expired`); prueba que falla
  si el contrato trae un `code` sin mensaje.
- **429**: aviso con cuenta atrás desde `Retry-After`; el botón se reactiva al terminar.
- **Formularios**: React Hook Form + Zod; los esquemas se derivan del contrato cuando se puede (límites de longitud,
  enums) para validar antes de enviar, pero la API sigue siendo la que decide.

### Layout

- Pública (registro, login, términos): centrada, sin navegación.
- Autenticada: barra superior (usuario, tema, salir), navegación lateral del proyecto (Resumen, Verificación,
  Contrato, Política, Identidades, Ejecuciones, Hallazgos) con indicadores de lo que falta (sin verificar, operaciones
  sin confirmar…).
- Admin: navegación propia (Estadísticas, Bitácora).
- Responsive desde 360 px; la matriz y las tablas grandes con desplazamiento horizontal propio, no de página.

### Textos

`next-intl` con `es` como único idioma; ningún texto visible en el código de los componentes. Fechas y números con
`Intl` en `es-MX` (zona del navegador, mostrando la fecha relativa y la absoluta en el tooltip).

### Catálogo

Una ruta `/_catalogo` (solo en desarrollo) con cada componente en sus estados, usada por las pruebas de accesibilidad
y de regresión visual.

## Pruebas

- Vitest + Testing Library por componente (teclado, foco, ARIA).
- `axe-core` sobre `/_catalogo` en claro y oscuro: 0 violaciones.
- Playwright: capturas del catálogo como regresión visual.
- Prueba de cobertura de mensajes: cada `code` del contrato tiene su texto.

## ✅ Criterio de aceptación

- 0 violaciones de axe en el catálogo, en los dos temas.
- Todo error muestra su `request_id` y se puede copiar.
- Todo el catálogo se usa solo con teclado.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Diseñar de más antes de tener pantallas | Solo los componentes que piden las fases 3–10; lo demás se añade cuando haga falta |
| Tailwind y la CSP | Tailwind se compila a un CSS estático: sin estilos en línea |
