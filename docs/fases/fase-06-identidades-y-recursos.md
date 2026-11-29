# Fase 6 · Identidades y recursos

[← Fase 5](fase-05-contrato-y-politica.md) · [Plan](../../PLAN.md) · Siguiente: [Fase 7 →](fase-07-ejecuciones.md)

## Objetivo

Que el analista dé de alta las identidades con las que Kotaro probará su API (sin volver a ver nunca sus secretos),
compruebe que funcionan y asigne a cada una sus recursos, a mano o descubriéndolos, resolviendo los ambiguos.

## Depende de

Fase 5 (las identidades de tipo `login` necesitan una operación del contrato).

## Operaciones del contrato

`listIdentities`, `createIdentity`, `updateIdentity`, `deleteIdentity`, `testIdentity`, `listResources`,
`createResource`, `updateResource`, `deleteResource`, `discoverResources`.

## Pantallas

| Ruta | Contenido |
|---|---|
| `/proyectos/[id]/identidades` | Lista: la anónima primero (sin acciones de editar o borrar), luego cada identidad con nombre, rol (`admin` / `user` / `other` + `role_label`), tipo, `credential_suffix` («••••x9Qk»), estado (`active`, `expired_credential`…), recursos, última prueba (fecha y código) |
| Alta / edición (diálogo) | Paso 1: nombre y rol. Paso 2: tipo de autenticación y sus campos (tabla de abajo). Paso 3: probar (opcional) |
| `/proyectos/[id]/identidades/[iid]` | Recursos de la identidad: tipo y valor; alta, edición, borrado |
| Descubrimiento (panel) | Botón «Descubrir recursos» → resultado: creados por identidad, **ambiguos** (vistos por varias identidades) con su explicación, peticiones usadas (≤ 100) y errores |

### Formulario por `auth_type`

| Tipo | Campos | Notas |
|---|---|---|
| `bearer` | `token` | Campo de tipo contraseña, sin autocompletar |
| `cookie` | `value` + `field_name` (nombre de la cookie) | |
| `header` | `value` + `field_name` (cabecera) | Validación local de las cabeceras prohibidas (`Host`, `Cookie`, `Content-*`, `X-Forwarded-*`…) antes de enviar |
| `login` | `username`, `password`, `login_operation_id` (selector con los POST/PUT del contrato) y avanzado: `username_field`, `password_field`, `token_field` | Explicar qué hace el login automático y que si no hay token se usa la cookie |

## Comportamientos

- **La credencial nunca vuelve**: al editar, los campos secretos aparecen vacíos con el texto «Sin cambios»; enviar
  vacío no la toca, escribir algo la **reemplaza entera**. Los valores se borran del estado del formulario al cerrar
  el diálogo.
- **Probar**: selector opcional de un GET; resultado `{ok, status_code, reason, operation}` en lenguaje claro
  («La API respondió 200 a GET /users/v1/me: la credencial funciona»). Un 401 deja la identidad en
  `expired_credential`: se avisa y se ofrece editarla. Exige el proyecto verificado (`project_not_verified` → enlace a
  la verificación).
- **Borrar** una identidad: confirmación que explica la baja lógica (borra la credencial y sus recursos y cierra sus
  hallazgos abiertos).
- **Ambiguos**: se muestran con «puede ser justamente un BOLA en el listado» y una acción para asignar cada uno a una
  identidad (`createResource`) o descartarlo.
- **Requisitos del motor**: aviso en la lista si hay menos de dos identidades con recursos («el módulo de acceso a
  objetos necesita al menos dos») y si no hay ninguna `admin` («el de acceso a funciones necesita una»).
- Errores con su texto: `anonymous_identity`, `identity_name_taken`, `invalid_login_operation`,
  `invalid_test_operation`, `no_test_operation`, `credential_unreadable`, `resource_taken`, `nothing_to_discover`.

## Pruebas

- Componentes: cada tipo muestra solo sus campos; cabeceras prohibidas; los secretos no quedan en el estado al cerrar.
- MSW: la anónima sin acciones; `status` desconocido como genérico; descubrimiento con ambiguos y errores.
- Playwright contra el laboratorio: dos identidades `login` en VAmPI (usuarios de prueba creados en el propio flujo),
  probarlas, descubrir recursos, asignar un ambiguo, y una `bearer` con un token falso que da `expired_credential`.
- Seguridad: buscar el secreto escrito en el DOM, en la caché de TanStack Query y en las respuestas del BFF tras
  guardar → no aparece.

## ✅ Criterio de aceptación

- Dos identidades de VAmPI con recursos, listas para BOLA, creadas solo desde la interfaz.
- La credencial no vuelve a aparecer en ninguna pantalla ni respuesta tras guardarla.
