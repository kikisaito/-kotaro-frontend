// Un mensaje por cada `code` de la API y del BFF (fase 2). Dice qué pasó y qué
// hacer; nunca se disculpa ni es vago. La interfaz decide por `code`, nunca por el
// `title` que manda la API (guía del backend §1).
//
// tests/unit/errors.test.ts falla si falta alguno de KNOWN_CODES.

/** Todos los códigos conocidos: genéricos, de negocio (guía §8) y del BFF. */
export const KNOWN_CODES = [
  // genéricos
  "bad_request",
  "unauthenticated",
  "forbidden",
  "not_found",
  "method_not_allowed",
  "conflict",
  "payload_too_large",
  "unsupported_media_type",
  "validation_error",
  "rate_limited",
  "internal_error",
  "unavailable",
  // de negocio
  "terms_required",
  "terms_outdated",
  "invalid_credentials",
  "account_locked",
  "mfa_required",
  "mfa_invalid",
  "mfa_setup_required",
  "mfa_already_enabled",
  "mfa_not_enabled",
  "admin_requires_mfa",
  "wrong_password",
  "email_unavailable",
  "registration_failed",
  "confirmation_mismatch",
  "active_runs",
  "last_admin",
  "destination_not_allowed",
  "lab_mismatch",
  "verification_failed",
  "project_not_verified",
  "invalid_contract",
  "contract_download_failed",
  "owner_field_required",
  "identity_name_taken",
  "anonymous_identity",
  "invalid_login_operation",
  "invalid_test_operation",
  "no_test_operation",
  "credential_unreadable",
  "resource_taken",
  "nothing_to_discover",
  "unknown_modules",
  "risk_confirmation_required",
  "run_active",
  "run_finished",
  "run_not_finished",
  "run_not_completed",
  "invalid_transition",
  "export_too_large",
  "package_invalid_target",
  "too_many_streams",
  // del BFF y del cliente
  "csrf_failed",
  "session_expired",
  "network_error",
] as const;

export type KnownCode = (typeof KNOWN_CODES)[number];

export const ERROR_MESSAGES: Record<KnownCode, string> = {
  bad_request: "La petición no es válida. Revisa los datos y vuelve a intentarlo.",
  unauthenticated: "Inicia sesión para continuar.",
  forbidden: "Tu cuenta no tiene permiso para hacer esto.",
  not_found: "No existe o no tienes acceso.",
  method_not_allowed: "Esta acción no está disponible aquí.",
  conflict: "El estado cambió mientras tanto. Recarga y vuelve a intentarlo.",
  payload_too_large: "El archivo o el formulario es demasiado grande.",
  unsupported_media_type: "Ese tipo de archivo no se admite aquí.",
  validation_error: "Hay datos que corregir en el formulario.",
  rate_limited: "Demasiadas peticiones seguidas. Espera un momento.",
  internal_error: "Algo falló en el servidor. Si se repite, comparte la referencia.",
  unavailable: "Kotaro no responde en este momento. Vuelve a intentarlo en unos segundos.",

  terms_required: "Acepta los términos de uso responsable antes de crear un proyecto.",
  terms_outdated: "Los términos cambiaron. Léelos y acepta la versión nueva.",
  invalid_credentials: "Usuario o contraseña incorrectos.",
  account_locked: "La cuenta está bloqueada por intentos fallidos. Espera para volver a intentarlo.",
  mfa_required: "Escribe el código de tu app de autenticación.",
  mfa_invalid: "El código no es correcto o ya se usó. Espera al siguiente y vuelve a intentarlo.",
  mfa_setup_required: "Primero genera el código QR del segundo factor.",
  mfa_already_enabled: "El segundo factor ya está activo.",
  mfa_not_enabled: "El segundo factor no está activo.",
  admin_requires_mfa: "Las cuentas de administración deben mantener el segundo factor.",
  wrong_password: "La contraseña actual no es correcta. Cuenta como un intento fallido.",
  email_unavailable: "Ese email ya está en uso en otra cuenta.",
  registration_failed: "No se pudo crear la cuenta con esos datos. Prueba con otro usuario o email.",
  confirmation_mismatch: "La confirmación no coincide. Escríbela exactamente como se indica.",
  active_runs: "Hay una ejecución en curso. Espera a que termine o cancélala.",
  last_admin: "Es la única cuenta de administración: no se puede quitar.",
  destination_not_allowed: "Esa URL no se puede auditar. Usa una dirección pública con http o https.",
  lab_mismatch: "Un proyecto de laboratorio no puede pasar a un destino público, ni al revés.",
  verification_failed: "No se encontró el código de verificación.",
  project_not_verified: "Verifica que la API es tuya antes de enviarle peticiones.",
  invalid_contract: "El contrato no se pudo leer.",
  contract_download_failed: "No se pudo descargar el contrato desde esa URL.",
  owner_field_required: "Las políticas de propiedad necesitan el campo que identifica al dueño.",
  identity_name_taken: "Ya hay una identidad con ese nombre en el proyecto.",
  anonymous_identity: "La identidad anónima no se puede editar ni borrar.",
  invalid_login_operation: "La operación de login debe ser un POST o un PUT del contrato.",
  invalid_test_operation: "Para probar una credencial elige un GET del contrato.",
  no_test_operation: "No hay un GET protegido sin parámetros para probar. Elige uno.",
  credential_unreadable: "La credencial guardada no se puede leer. Vuelve a escribirla.",
  resource_taken: "Ese recurso ya pertenece a otra identidad.",
  nothing_to_discover: "No hay listados en el contrato para descubrir recursos. Añádelos a mano.",
  unknown_modules: "Algunos módulos ya no están disponibles. Recarga la lista.",
  risk_confirmation_required: "Confirma que entiendes el riesgo de los módulos marcados.",
  run_active: "Ya hay una ejecución activa en este proyecto.",
  run_finished: "La ejecución ya terminó.",
  run_not_finished: "La ejecución todavía no termina.",
  run_not_completed: "Solo se genera desde una ejecución completada.",
  invalid_transition: "El hallazgo cambió de estado mientras tanto.",
  export_too_large: "Son demasiados hallazgos para exportar. Filtra un poco más.",
  package_invalid_target: "No se puede generar el paquete para este destino.",
  too_many_streams: "Tienes demasiadas pestañas siguiendo ejecuciones en vivo.",

  csrf_failed: "La petición no salió de Kotaro y se rechazó. Recarga la página.",
  session_expired: "Tu sesión terminó. Vuelve a iniciar sesión.",
  network_error: "Sin conexión con Kotaro. Revisa tu red.",
};

/** El mensaje de un código; uno desconocido cae en el genérico de su estado (regla D2). */
export function errorMessage(code: string, status?: number): string {
  if (code in ERROR_MESSAGES) return ERROR_MESSAGES[code as KnownCode];
  if (status !== undefined && status >= 500) return ERROR_MESSAGES.unavailable;
  if (status === 401) return ERROR_MESSAGES.unauthenticated;
  if (status === 403) return ERROR_MESSAGES.forbidden;
  if (status === 404) return ERROR_MESSAGES.not_found;
  if (status === 409) return ERROR_MESSAGES.conflict;
  if (status === 422) return ERROR_MESSAGES.validation_error;
  if (status === 429) return ERROR_MESSAGES.rate_limited;
  return ERROR_MESSAGES.bad_request;
}
