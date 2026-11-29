# Fase 5 · Contrato y política

[← Fase 4](fase-04-proyectos-y-verificacion.md) · [Plan](../../PLAN.md) · Siguiente: [Fase 6 →](fase-06-identidades-y-recursos.md)

> **Estado: hecha** (2026-11-29). Ver «Resultado» al final.

## Objetivo

Que el analista suba el OpenAPI de su API, vea qué cambió entre versiones y confirme la política de cada operación
(nada se prueba sin confirmar), una por una o en bloque.

## Depende de

Fase 4.

## Operaciones del contrato

`importContract`, `importContractFromUrl`, `listContracts`, `getContractVersion`, `getContractDocument`,
`listOperations`, `updateOperations`, `updateOperation`.

## Pantallas

| Ruta | Contenido |
|---|---|
| `/proyectos/[id]/contrato` | Importar: **archivo** (arrastrar o elegir, `.yaml`/`.yml`/`.json`, ≤ 5 MB comprobado antes de enviar), **pegar** (área de texto) o **URL**. Lista de versiones (número, fuente, título, versión OpenAPI, operaciones, fecha, sha256 corto) |
| `/proyectos/[id]/contrato/[n]` | Detalle de una versión: avisos (`warnings`) con su explicación, **diferencias** (`added` / `removed` / `modified`) y descarga del documento original |
| `/proyectos/[id]/politica` | Tabla de operaciones: método, ruta, `operation_id`, seguridad declarada, política sugerida, política confirmada, `owner_field`, parámetros de recurso. Filtros: pendientes / confirmadas / retiradas (`include_retired=1`), método, texto. Resumen `confirmed / total` |

## Comportamientos

- **Importar archivo**: el BFF envía el contenido con `Content-Type: application/yaml` o `application/json` según la
  extensión y el contenido; nunca se interpreta el YAML en el navegador (no hace falta y evita bombas).
- **Errores de importación** (`422 invalid_contract` + `reason`): texto por cada uno (`empty`, `not_utf8`,
  `invalid_json`, `invalid_yaml` con la línea, `yaml_alias` explicando que no se admiten anclas, `unsupported_version`
  sugiriendo convertir Swagger 2 a OpenAPI 3, `not_openapi`, `no_paths`, `no_operations`, `too_large`, `too_deep`,
  `too_many_operations`). `contract_download_failed` y `destination_not_allowed` para la URL.
- **Avisos** (no bloquean): `external_ref`, `broken_ref`, `servers_mismatch` («se usará la URL base del proyecto»),
  `duplicate_operation`, `invalid_path`.
- **Diferencias**: las operaciones retiradas avisan que sus hallazgos abiertos se cerraron (`operation_retired`).
- **Política una a una**: selector con las 5 plantillas (`public`, `authenticated`, `owner_only`, `owner_or_admin`,
  `admin_only`) y explicación de cada una. Para las de propiedad, el campo `owner_field` es obligatorio
  (`422 owner_field_required`), con sugerencias de los nombres de campos del esquema de respuesta cuando estén. Cambiar
  de plantilla avisa que se borra el `owner_field`. «Quitar confirmación» (`policy: null`).
- **Política en bloque**: selección múltiple (≤ 500), «Confirmar la sugerida» y «Aplicar plantilla». Respuesta
  `{updated}` → toast con el número y recarga de la tabla.
- **Aviso educativo**: «La seguridad que declara el contrato puede estar mal (VAmPI lo hace): revisa la sugerida».
- La tabla aguanta cientos de operaciones: virtualizada o paginada en el cliente.

## Pruebas

- Componentes: cada `reason` y cada `warning` tiene su texto; el formulario de propiedad exige `owner_field`.
- MSW: contrato con diferencias de los tres tipos; operaciones retiradas; 500 operaciones (rendimiento de la tabla).
- Playwright contra el laboratorio: importar `openapi-vampi.yml` por archivo, por pegado y por URL (la del propio VAmPI
  en el laboratorio); confirmar en bloque las sugeridas y poner `owner_only` con su `owner_field` en las de libros;
  comprobar `confirmed = 14`.
- Un YAML con anclas y alias se rechaza con el mensaje de `yaml_alias`.

## ✅ Criterio de aceptación

- El contrato de VAmPI se importa y sus 14 operaciones quedan confirmadas desde la interfaz.
- Las diferencias entre dos versiones se ven correctamente.
- Ningún error de importación muestra un mensaje genérico si tiene `reason` conocido.

## Resultado (2026-11-29)

| Pantalla | Dónde |
|---|---|
| Importar por archivo (≤ 5 MB comprobado antes), pegado o URL; el YAML se manda tal cual, sin interpretarlo en el navegador | `src/app/(app)/proyectos/[id]/contrato/contract.tsx` |
| Resultado: avisos, diferencias (añadidas, modificadas, retiradas) y el paso siguiente | `contract-parts.tsx` |
| Versiones y detalle de una versión, con la descarga del documento original por el BFF | `contrato/[n]/` |
| Política: filtros (pendientes, confirmadas, retiradas, método, texto), selección múltiple, «Confirmar la sugerida» agrupando por política, aplicar una plantilla con su campo del dueño | `src/app/(app)/proyectos/[id]/politica/policy.tsx`, `bulk.ts` |
| Edición de una operación: las 5 plantillas explicadas, campo del dueño obligatorio en las de propiedad, parámetros de recurso, quitar la confirmación | `operation-editor.tsx` |

**Pruebas**: el plan de confirmación en bloque (agrupa por política, aparta las de propiedad sin campo del dueño y
las sin sugerencia) y el tipo del contrato por extensión o contenido, unitarias; en el e2e, el contrato de VAmPI se
importa por archivo (14 operaciones), un YAML con anclas se rechaza con la explicación de `yaml_alias` y las 14
operaciones quedan confirmadas desde la interfaz.

**Hallazgos de la fase**:

- **El gateway frenaba el listado de versiones**: la regla de subida de contratos (la zona de login, 30 por minuto)
  se aplicaba a la ruta entera, también al GET que lista las versiones y que TanStack Query vuelve a pedir. Con dos
  importaciones seguidas, el listado y la subida respondían 429. Ahora hay una zona `upload` cuya clave solo existe
  para el POST, y el GET va con el límite general. Estaba también en el `server` `:9443` de la API.
- openapi-typescript marcaba como obligatorios los campos con `default` (Pydantic pone `null`): `defaultNonNullable:
  false` al generar, porque en las peticiones esos campos son opcionales.
