# Fase 10 · Administración

[← Fase 9](fase-09-reportes-y-proteccion.md) · [Plan](../../PLAN.md) · Siguiente: [Fase 11 →](fase-11-seguridad.md)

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
