// Ayuda por `reason` (los motivos que la API añade a algunos errores). Sacados del
// código del backend (safe_http.py, routes/projects.py, openapi_import.py,
// verification.py) y de docs/plataforma/api.md. Uno desconocido cae en el genérico.

/** destination_not_allowed: por qué no se puede auditar esa URL. */
export const DESTINATION_REASONS: Record<string, string> = {
  invalid_url: "La URL no es válida. Escribe la dirección completa, con http:// o https://.",
  userinfo_in_url: "Quita el usuario y la contraseña de la URL: las credenciales van en las identidades.",
  query_or_fragment: "Quita la parte de ? o # de la URL: solo la base de la API.",
  invalid_host: "El nombre del servidor no es válido.",
  invalid_port: "El puerto no es válido.",
  local_name: "Es un nombre local (localhost, .local, .internal…). Kotaro solo audita APIs públicas.",
  private_address:
    "Apunta a una dirección privada, de loopback o de metadatos de la nube. Kotaro solo audita APIs públicas.",
  host_not_allowed: "Ese servidor no está permitido.",
  internal_service_not_allowed: "Es un servicio interno de Kotaro: no se puede auditar.",
  too_many_redirects: "La URL redirige demasiadas veces.",
  lab_mode_disabled: "El modo laboratorio está apagado en esta instalación.",
};

/** verification_failed: qué buscar cuando no se encontró el código. */
export const VERIFICATION_REASONS: Record<string, string> = {
  file_not_found:
    "No se encontró el archivo en esa URL. Revisa la ruta exacta y que el servidor lo sirva sin pedir sesión.",
  content_mismatch:
    "El archivo existe pero no contiene el código exacto. Copia el contenido tal cual, sin espacios ni saltos de más.",
  http_status: "El servidor respondió con un error al pedir el archivo.",
  dns_missing:
    "No hay un registro TXT con el valor. Los cambios de DNS pueden tardar unos minutos en propagarse.",
  dns_error: "No se pudo consultar el DNS del dominio. Vuelve a intentarlo en unos minutos.",
  dns_not_applicable: "El host es una dirección IP: usa el método del archivo.",
  connection_error: "No se pudo conectar con el servidor.",
  timeout: "El servidor tardó demasiado en responder.",
  tls_error: "El certificado TLS del servidor no es válido.",
  blocked_destination: "El destino no está permitido (por ejemplo, resuelve a una dirección privada).",
  lab_not_allowed: "Este proyecto no es del laboratorio: usa el archivo o el DNS.",
  lab_project: "Es un proyecto del laboratorio: usa el método de laboratorio.",
};

/** invalid_contract: por qué no se pudo leer el OpenAPI. */
export const CONTRACT_REASONS: Record<string, string> = {
  empty: "El archivo está vacío.",
  not_utf8: "El archivo no está en UTF-8.",
  invalid_json: "No es un JSON válido.",
  invalid_yaml: "No es un YAML válido.",
  yaml_alias:
    "Usa anclas y alias de YAML (& y *). No se admiten: permiten documentos que se expanden sin límite. Expande esas partes a mano.",
  unsupported_version:
    "Es Swagger 2. Conviértelo a OpenAPI 3.0 o 3.1 (por ejemplo con swagger2openapi) y vuelve a subirlo.",
  not_openapi: "No parece un documento OpenAPI (falta la clave openapi).",
  no_paths: "El contrato no tiene rutas (paths).",
  no_operations: "El contrato no tiene operaciones.",
  too_large: "El contrato pasa de 5 MB.",
  too_deep: "El contrato está anidado demasiado hondo.",
  too_many_operations: "El contrato tiene demasiadas operaciones.",
};

/** Avisos de una importación (no la bloquean). */
export const CONTRACT_WARNINGS: Record<string, string> = {
  external_ref:
    "Tiene referencias a archivos o URLs externas: Kotaro nunca las sigue, así que esas partes quedan sin esquema.",
  broken_ref: "Tiene referencias internas que no existen.",
  servers_mismatch:
    "Los servers del contrato no coinciden con la URL del proyecto: se usará la URL del proyecto.",
  duplicate_operation: "Hay operaciones repetidas: se usa la primera.",
  invalid_path: "Alguna ruta no es válida y se ignoró.",
};

export function reasonText(
  map: Record<string, string>,
  reason: string | undefined,
  fallback: string,
): string {
  return (reason && map[reason]) || fallback;
}
