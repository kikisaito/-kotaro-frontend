# Fase 4 · Proyectos y verificación de propiedad

[← Fase 3](fase-03-cuentas.md) · [Plan](../../PLAN.md) · Siguiente: [Fase 5 →](fase-05-contrato-y-politica.md)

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
