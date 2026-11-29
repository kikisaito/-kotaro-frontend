# Fase 2 · Sistema de diseño y estructura

[← Fase 1](fase-01-contrato-y-bff.md) · [Plan](../../PLAN.md) · Siguiente: [Fase 3 →](fase-03-cuentas.md)

> **Estado: hecha** (2026-11-29). Ver «Resultado» al final.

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

## Resultado (2026-11-29)

### Dirección visual: un cuaderno de inspección

| Decisión | Elegida | Por qué |
|---|---|---|
| Paleta | Papel frío (`#f3f6f8`), tinta azul profunda (`#14202b`) y un solo acento: el índigo de la tinta de sello (`#3d3bb0`) | Se descartaron a propósito la estética «hacker» (negro y verde ácido), la editorial cálida (crema y terracota) y el kit de tarjetas SaaS |
| Tipografía | Atkinson Hyperlegible Next y su Mono, servidas por `next/font` desde el propio frontend | Diseñada para la legibilidad: encaja con la accesibilidad como requisito. La mono solo para el contenido técnico (métodos, rutas, evidencia) |
| Pieza memorable | El **recorrido del proyecto** (verificar → contrato → política → identidades → ejecutar → hallazgos), numerado porque es una secuencia real, con un **sello** por paso | Todo lo demás es sobrio: bordes finos, radios pequeños, sin sombras salvo en lo que flota |
| Severidad | Escala propia con una marca de relleno (`■■■□`) además del color y el texto | Se lee sin color |

### Piezas

| Pieza | Dónde |
|---|---|
| Tokens (claro y oscuro, del sistema o elegido con una cookie no sensible) | `src/app/globals.css` |
| Componentes: botón, campos con error enlazado, insignias, sello, diálogo, confirmación peligrosa, menú, pestañas, tooltip, avisos, tabla con orden, bloque de código, progreso, los cuatro estados | `src/components/ui/` |
| Layouts: público, con sesión (barra superior, menú de cuenta, tema) y el recorrido del proyecto | `src/components/layout/` |
| Sesión en el navegador (usuario y token CSRF en memoria; al terminar la sesión, al login) | `src/components/session.tsx` |
| Mensajes por `code` (56: los 52 de la guía, `too_many_streams` y los del BFF y el cliente) | `src/i18n/errors.ts` |
| Nombres de los enums con su tono; un valor nuevo se muestra como «Otro (valor)» | `src/i18n/labels.ts` |
| Fechas, números y duraciones en `es-MX` | `src/lib/format.ts` |
| Catálogo (`/catalogo`, solo en desarrollo o con `KOTARO_CATALOG=1`) | `src/app/catalogo/` |

### Pruebas

- **Contraste** (`tests/unit/contrast.test.ts`): lee los tokens del CSS y exige ≥ 4,5:1 para todo texto sobre el papel y
  las dos superficies, y ≥ 3:1 para los bordes de los controles, en los dos temas.
- **Navegador** (`tests/e2e/catalog.spec.ts`, job `build` del CI): axe con WCAG 2.2 AA en claro y oscuro, cero
  errores de CSP o de JS y cero respuestas fallidas; el diálogo peligroso atrapa el foco y exige el texto exacto; la
  cuenta atrás de `Retry-After`; la evidencia con `<script>` se ve como texto; el primer Tab va a «Ir al contenido».

### Hallazgos de la fase

- **Las pestañas y el visor de avisos de Radix escriben atributos `style` en el HTML del servidor**, que la CSP sin
  `'unsafe-inline'` bloquea (tres errores en la consola). Las pestañas pasaron a ser propias (patrón WAI-ARIA, sin
  estilos en línea) y el visor de avisos se monta solo en el navegador. La prueba de humo no lo veía: hizo falta el
  navegador real.
- Un borde de control no llegaba a 3:1: `--line-strong` ajustado en los dos temas.
- Con `SESSION_SECRET` obligatorio en producción, el humo, Playwright y el arranque de la imagen en el CI usan uno
  aleatorio de usar y tirar.

### Desviaciones del plan

- **Textos**: catálogos propios en TypeScript (`src/i18n/`) en lugar de `next-intl`. Con un solo idioma, evita otra
  dependencia y otro middleware; añadir inglés es duplicar los catálogos y elegir uno.
- **MSW**: no hizo falta todavía; las pantallas de las fases siguientes lo usan donde el laboratorio no puede producir
  un caso.
