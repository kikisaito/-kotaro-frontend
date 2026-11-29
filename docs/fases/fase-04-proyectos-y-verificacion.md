# Fase 4 · Proyectos y verificación de propiedad

[← Fase 3](fase-03-cuentas.md) · [Plan](../../PLAN.md) · Siguiente: [Fase 5 →](fase-05-contrato-y-politica.md)

> **Estado: hecha** (2026-11-29). Ver «Resultado» al final.

## Objetivo

Que el analista registre su API, vea el estado de cada proyecto de un vistazo y pruebe que el host es suyo, entendiendo
por qué falla la verificación cuando falla.

## Depende de

Fase 3.

## Operaciones del contrato

`listProjects`, `createProject`, `getProject`, `updateProject`, `deleteProject`, `getVerification`,
`checkVerification`.

## Pantallas

| Ruta | Contenido |
|---|---|
| `/proyectos` | Tarjetas o tabla: nombre, host, insignia de verificación, hallazgos abiertos por severidad (`summary.open_findings`), última ejecución, «Concluido» (`summary.concluded`). Vacío: explicación del flujo y botón «Nuevo proyecto» |
| `/proyectos/nuevo` | Nombre (1–100), descripción (≤ 500), URL base. Ayuda con los destinos permitidos |
| `/proyectos/[id]` | Resumen: datos, **lista de pasos** del flujo (verificar → contrato → política → identidades → ejecutar) con lo que falta, hallazgos abiertos, última ejecución. Editar y borrar |
| `/proyectos/[id]/verificacion` | Los métodos disponibles en pestañas: **archivo** (URL exacta y contenido, con botón copiar), **DNS TXT** (nombre, tipo, valor) y **laboratorio** (solo si `methods.lab.available`). Botón «Comprobar» por método |

## Comportamientos

| Situación | Respuesta | Interfaz |
|---|---|---|
| Términos sin aceptar | `409 terms_required` | Redirección a `/terminos` (no debería pasar por la guarda de la fase 3, pero se trata) |
| URL no permitida | `422 destination_not_allowed` + `reason` | Mensaje por motivo (IP privada, localhost, con credenciales, con query…) junto al campo |
| Cambiar de laboratorio a público o al revés | `422 lab_mismatch` | Explicación |
| Editar la URL a otro host | 200 con `verification.status = pending` | **Antes** de guardar: aviso «Cambiar el host obliga a verificar de nuevo» y confirmación |
| Verificación fallida | `422 verification_failed` + `reason` + `found` | Ayuda por cada `reason`: `file_not_found` (con el estado HTTP), `content_mismatch` (qué había), `dns_missing`, `dns_error`, `dns_not_applicable`, `connection_error`, `timeout`, `tls_error`, `blocked_destination`, `lab_not_allowed`, `lab_project`. Un `reason` desconocido muestra el genérico |
| Borrar | `confirm_name` exacto; `409 active_runs` | Diálogo de confirmación peligrosa; explica que borra todo (contratos, identidades, hallazgos) |
| Proyecto ajeno o inexistente | 404 | Página «No encontrado» (igual en los dos casos) |

- `found` es texto de un servidor ajeno: se muestra como texto, truncado y en un bloque de código.
- La comprobación DNS puede tardar: botón con estado de carga y sin reenvíos dobles.
- Tras verificar, el paso siguiente (contrato) queda resaltado.

## Pruebas

- Componentes: cada `reason` de `destination_not_allowed` y de `verification_failed` tiene su texto.
- MSW: proyecto sin datos, con hallazgos, concluido; un `status` de verificación desconocido se pinta como genérico.
- Playwright contra el laboratorio: crear el proyecto de VAmPI (`KOTARO_LAB_TARGETS`), verificar con `lab`, editar el
  nombre (sigue verificado), editar el host (vuelve a `pending`), borrar.
- XSS: un proyecto cuyo nombre y descripción son `<img src=x onerror=alert(1)>` se ve como texto.

## ✅ Criterio de aceptación

- Un proyecto de laboratorio queda verificado desde la interfaz.
- Cada `reason` de fallo tiene su ayuda.
- El aviso de re-verificación aparece antes de guardar un cambio de host.

## Resultado (2026-11-29)

| Pantalla | Dónde |
|---|---|
| Lista de proyectos (hallazgos abiertos por severidad, verificación, última ejecución, sello de concluido) | `src/app/(app)/proyectos/project-list.tsx` |
| Alta y edición (límites de `ProjectIn`, motivo de `destination_not_allowed` junto al campo, aviso de re-verificación antes de guardar otro host) | `src/app/(app)/proyectos/project-form.tsx` |
| Resumen del proyecto con el siguiente paso, edición y borrado con el nombre exacto | `src/app/(app)/proyectos/[id]/summary.tsx` |
| Verificación: archivo, DNS y laboratorio en pestañas, con ayuda por cada `reason` y lo encontrado como texto | `src/app/(app)/proyectos/[id]/verificacion/` |
| Marco del proyecto con el recorrido y sus sellos, calculados del estado real | `src/app/(app)/proyectos/[id]/project-frame.tsx`, `steps.ts` |
| Textos de los motivos (`destination_not_allowed`, `verification_failed`, `invalid_contract`, avisos), sacados del código del backend | `src/i18n/reasons.ts` |
| Consultas compartidas con claves por proyecto (una mutación invalida todo el proyecto) | `src/lib/api/queries.ts` |

**Pruebas**: `steps.ts` con pruebas unitarias (proyecto nuevo, política a medias, identidades sin recursos, concluido)
y el e2e `tests/e2e/lab/project.spec.ts`: una URL privada se rechaza con su motivo; el proyecto de VAmPI se crea y se
verifica con el método de laboratorio; axe sin violaciones.

**Hallazgo**: `docker-compose.lab.yml` del backend redefinía las redes de `platform-api` y dejaba fuera
`platformapi`: en modo laboratorio el frontend no llegaba a la API. Corregido en el backend.
