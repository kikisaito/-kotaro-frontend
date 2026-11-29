# Fase 10 · Administración

[← Fase 9](fase-09-reportes-y-proteccion.md) · [Plan](../../PLAN.md) · Siguiente: [Fase 11 →](fase-11-seguridad.md)

> **Estado: hecha** (2026-11-29). Ver «Resultado» al final.

## Objetivo

Que un administrador vea cómo se usa la plataforma (métricas anónimas) y revise la bitácora de seguridad, sin acceso
a proyectos ni hallazgos de nadie, y que el requisito de MFA se entienda en vez de chocar con un 403.

## Depende de

Fases 3 (MFA) y 2.

## Operaciones del contrato

`getAdminStats`, `listAuditLog`.

## Pantallas

| Ruta | Contenido |
|---|---|
| `/admin` | Estadísticas (`days`: 7, 30, 90): totales; actividad diaria (`new_users`, `projects_created`, `runs_started`…) en una gráfica de líneas; hallazgos por módulo, por OWASP y por severidad (barras); días hasta resolver; regresiones. Todo anónimo |
| `/admin/bitacora` | Tabla de la más reciente a la más antigua: fecha, tipo de evento, usuario, IP enmascarada (`/24`), detalle. Filtros: `event_type`, `user_id`, `since`. Paginación por cursor (`before_id = next_before_id`, «Cargar más») |

## Comportamientos

- **Guardas**: el menú de admin solo aparece si `getMe.role = admin`. Al entrar:
  - sin MFA activo → pantalla «Activa el segundo factor para administrar» con enlace a `/cuenta/mfa`;
  - con MFA pero sesión iniciada sin código (`403 mfa_required`) → «Vuelve a entrar con tu código» y cierre de sesión
    controlado hacia `/entrar?volver=/admin`.
  La sesión del BFF guarda si se entró con segundo factor (`mfa_session`, fase 1) para decidirlo sin llamar a la API,
  pero la API sigue siendo la que decide.
- Un analista que escribe `/admin` a mano recibe «No encontrado» (no revela que existe).
- El admin **no** ve proyectos: su navegación no incluye `/proyectos` (si navega a ella, ve solo sus propios
  proyectos, como cualquier usuario).
- Gráficas accesibles: cada una con su tabla equivalente («ver datos») y colores del sistema de diseño (fase 2);
  Recharts compilado en el bundle (sin CDN; compatible con la CSP).
- Los detalles de la bitácora son datos: se muestran como texto/JSON, nunca como HTML.
- Un `event_type` nuevo se muestra tal cual, sin romper el filtro.

## Pruebas

- MSW: admin sin MFA, admin con MFA sin sesión de segundo factor, admin completo, analista; bitácora vacía y con
  varias páginas.
- Playwright contra la API real: crear un admin (script de semilla del backend), activar MFA, entrar con código, ver
  estadísticas y paginar la bitácora hasta el final; entrar sin código → pantalla de MFA, no un 403 en blanco.
- axe en las dos pantallas, incluidas las gráficas.

## ✅ Criterio de aceptación

- Un admin sin sesión con segundo factor llega a la pantalla que le explica qué hacer, nunca a un 403 en blanco.
- La bitácora se pagina por cursor hasta el final sin duplicados ni huecos.
- Ninguna pantalla de admin muestra datos de proyectos de otros usuarios.

## Resultado (2026-11-29)

| Pieza | Dónde |
|---|---|
| Guardas: `/admin` responde 404 a un analista (no revela que existe); a un admin sin MFA o con una sesión sin código, una pantalla que explica qué hacer, antes del 403 de la API | `src/app/(app)/admin/layout.tsx`, `gate.tsx` |
| Estadísticas: totales, actividad diaria en pequeños múltiplos (una serie por gráfica), hallazgos por severidad, módulo y OWASP, días hasta resolver y regresiones; cada gráfica con su tabla | `admin/stats.tsx`, `src/components/charts/charts.tsx` |
| Bitácora: filtros (tipo de evento, usuario, desde), paginación por cursor, IP enmascarada, detalle como texto | `admin/bitacora/audit-log.tsx` |

**Gráficas**: SVG propio en lugar de Recharts. Usan atributos de presentación (`fill`, `width`) y no `style`, así que
la CSP no las bloquea ni en el HTML del servidor; una serie por gráfica (sin leyenda ni paleta categórica), valores en
tinta como texto, `<title>` en cada marca y tabla equivalente.

**Pruebas**: en el e2e, un analista recibe 404 en `/admin`; se le activa el MFA desde la interfaz y se le promueve a
admin con `psql` en la BD local (la API no tiene un endpoint para eso y la BD exige el MFA a todo admin); con el
código ve las estadísticas, cambia el periodo, pagina la bitácora hasta «No hay más eventos» y filtra por tipo; axe
sin violaciones.

**Nota**: un admin siempre tiene el MFA activo (lo exige la BD) y la API solo lo deja entrar con el código, así que la
pantalla «vuelve a entrar con tu código» solo aparece con una sesión de antes de un cambio de rol. Está, pero el e2e no
puede provocarla.
