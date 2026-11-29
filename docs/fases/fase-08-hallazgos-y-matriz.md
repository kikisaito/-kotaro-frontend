# Fase 8 · Hallazgos y matriz

[← Fase 7](fase-07-ejecuciones.md) · [Plan](../../PLAN.md) · Siguiente: [Fase 9 →](fase-09-reportes-y-proteccion.md)

> **Estado: hecha** (2026-11-29). Ver «Resultado» al final.

## Objetivo

Que el analista entienda qué encontró Kotaro, qué tan grave es, cómo corregirlo y qué cubre el paquete de protección;
que pueda aceptar un riesgo o marcar un falso positivo con su justificación, y ver la cobertura completa de una
ejecución en la matriz identidad × operación.

## Depende de

Fase 7.

## Operaciones del contrato

`listFindings`, `getFinding`, `acceptFinding`, `revertFinding`, `exportFindings`, `getRunMatrix`.

## Pantallas

| Ruta | Contenido |
|---|---|
| `/proyectos/[id]/hallazgos` | Lista ordenada de la más grave a la menos. Filtros: estado, severidad (múltiples), «solo abiertos» (`open=true`), módulo, operación, identidad. **Agrupar** por `finding_type` (+ `rule` en ZAP y Nuclei), nunca por `title`. Paginación (`limit` ≤ 200, `offset`) con total. Botón exportar a Excel con los filtros actuales |
| `/proyectos/[id]/hallazgos/[fid]` | Detalle: título, severidad, estado, OWASP y CWE (con enlace a la referencia), operación, identidad, primera y última ejecución, ocurrencias. **Qué hacer** (`catalog.recommendation`), referencias, **¿lo cubre el paquete?** (`catalog.gateway_mitigation`; si es nulo: «se corrige en el código»). Evidencia de las 20 últimas ocurrencias (enmascarada). Línea de tiempo (`events`). Aceptar / revertir |
| `/proyectos/[id]/ejecuciones/[n]/matriz` | Identidades (columnas) × operaciones (filas); cada celda muestra el veredicto por módulo (`pass`, `fail`, `skipped`, `error`) y al abrirla, `variant`, `expected` y `observed`. Totales. Filtros por módulo y veredicto |

## Comportamientos

- **Filtros en la URL** (`?status=new,regression&severity=critical,high`): se comparten, sobreviven a recargar y
  funcionan con el botón atrás.
- **Estados explicados** en una leyenda fija: `new`, `persistent`, `regression`, `accepted` y `resolved` como
  **«se volvió a probar y ya no aparece»** (no «no apareció»). Lo no evaluado conserva su estado: decirlo cuando una
  ejecución se canceló o tuvo celdas `skipped`.
- **Aceptar**: diálogo con `reason` (`accepted_risk` / `false_positive`) y `justification` (10–1000, contador). La
  respuesta es el detalle completo: se redibuja con ella y se invalidan la lista y el resumen del proyecto.
  `409 invalid_transition` (`current_status`) → recargar y explicar.
- **Revertir**: solo desde `accepted`, con confirmación.
- **Evidencia**: datos de la API auditada, **no confiables**. Se muestran como texto en bloques de código, con
  límite de tamaño visible y «ver más»; JSON formateado en el cliente sin evaluarlo; nunca como HTML ni enlaces
  automáticos.
- **Exportar**: descarga `.xlsx` vía BFF (relevo sin leer); `422 export_too_large` (> 5 000) → pedir más filtros.
- **Matriz grande**: virtualizada en las dos direcciones, encabezados fijos; legible con lector de pantalla
  (tabla real con `scope`, no un lienzo).
- `finding_type`, `module`, `severity` o `status` desconocidos → genérico, nunca un error.

## Pruebas

- Unidad: agrupación por `finding_type` + `rule` (dos títulos iguales de tipos distintos quedan separados; el mismo
  tipo con títulos distintos queda junto); serialización de filtros en la URL.
- MSW: lista vacía, con 200 elementos, con valores de enum nuevos; detalle sin `gateway_mitigation`.
- Playwright contra el laboratorio (tras la ejecución completa de VAmPI de la fase 7, con todos los módulos):
  las fallas que el backend detecta en VAmPI (13 de las 14 de `scripts/plataforma/lab-expected.json`) visibles como
  hallazgos y agrupadas por tipo; aceptar uno como falso positivo y revertirlo; exportar; abrir la matriz y una
  celda `fail` de BOLA.
- XSS: evidencia con `<script>`, `javascript:` y secuencias ANSI se ve como texto.

## ✅ Criterio de aceptación

- Las 13 fallas de VAmPI que detecta el backend (validación de su fase 11) se ven como hallazgos, agrupados por tipo.
- «Resuelto» está explicado en la interfaz como «se volvió a probar».
- La evidencia nunca se interpreta como HTML.

## Resultado (2026-11-29)

| Pieza | Dónde |
|---|---|
| Lista: filtros de severidad y estado (varios), solo abiertos, identidad, en la URL; agrupada por `finding_type` + `rule` o en lista; paginación; exportar a Excel con los filtros | `src/app/(app)/proyectos/[id]/hallazgos/findings.tsx` |
| Qué significa cada estado, con «resuelto» = «se volvió a probar y ya no aparece» | `src/lib/findings.ts` (`STATUS_HELP`) |
| Detalle: qué hacer, si lo cubre el paquete, referencias (solo `https` como enlace), evidencia como texto, historia, aceptar (motivo y justificación de 10 a 1000) y revertir | `hallazgos/[fid]/finding.tsx` |
| Matriz identidad × operación: tabla real con encabezados de fila y columna, filtros por módulo y veredicto, detalle de cada celda (variante, esperado, observado) | `ejecuciones/[n]/matriz/matrix.tsx` |

**Pruebas**: agrupación (nunca por título; la regla separa en ZAP y Nuclei; de la más grave a la menos) y filtros en
la URL (ida y vuelta, valores raros ignorados), unitarias. En el e2e: el grupo de BOLA aparece; un filtro cambia la
URL; aceptar como falso positivo y revertir; la matriz filtrada por fallas y el detalle de una celda; el Excel se
descarga.

**Hallazgos de la fase**:

- El BOLA de VAmPI solo aparece si la política del detalle de un libro es «solo el dueño» con su parámetro de
  recurso: la sugerida (de un contrato que declara mal su seguridad) no basta. El e2e lo configura con el editor de
  operación, como lo haría el analista, igual que la validación del backend.
- **Next precarga cada enlace visible**: el reporte y la lista de hallazgos tienen uno por hallazgo, y con muchos el
  gateway respondía 429 a la navegación. Los enlaces de las listas largas van sin precarga (`prefetch={false}`).
