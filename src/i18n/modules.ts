// Los módulos del motor (docs/plataforma/api.md del backend, fases 6 a 8). La lista
// disponible y si son de riesgo la da la API (listRuns.available_modules); esto solo
// los explica. Un módulo nuevo se muestra con su nombre.

export type ModuleInfo = { label: string; owasp: string; what: string; needs?: string };

export const MODULES: Record<string, ModuleInfo> = {
  authentication: {
    label: "Autenticación",
    owasp: "API2",
    what: "Operaciones protegidas que responden sin token, con un token vacío, inválido o con la firma alterada, y secretos JWT débiles.",
  },
  configuration: {
    label: "Configuración",
    owasp: "API8",
    what: "Cabeceras de seguridad, banner del servidor, CORS con un origen ajeno, errores que revelan detalles internos y HTTP sin TLS.",
  },
  object_access: {
    label: "Acceso a objetos (BOLA)",
    owasp: "API1",
    what: "Cada identidad pide los recursos de la otra, solo con GET.",
    needs: "Dos identidades con recursos y operaciones con política de propiedad.",
  },
  function_access: {
    label: "Acceso a funciones (BFLA)",
    owasp: "API5",
    what: "Las identidades sin rol de administración (y la anónima) ejecutan las operaciones «solo administración».",
    needs: "Una identidad normal, una de administración y operaciones «solo administración».",
  },
  properties: {
    label: "Propiedades (BOPLA)",
    owasp: "API3",
    what: "Campos que la respuesta expone sin declararlos, y altas con campos protegidos (admin, role…). Escribe en tu API.",
  },
  resource_consumption: {
    label: "Consumo de recursos",
    owasp: "API4",
    what: "Ráfaga de peticiones, logins fallidos seguidos, cuerpos grandes y paginación sin tope. Corre al final: puede activar el límite de tu API.",
  },
  sql_injection: {
    label: "Inyección SQL",
    owasp: "CWE-89",
    what: "Indicios en los parámetros de ruta y query de los GET, sin nada que modifique datos.",
  },
  zap: {
    label: "OWASP ZAP",
    owasp: "Varias",
    what: "Escaneo pasivo y activo guiado por el contrato, autenticado con la primera identidad activa.",
  },
  nuclei: {
    label: "Nuclei",
    owasp: "Varias",
    what: "≈ 560 plantillas para APIs (JWT, CORS, exposición, depuración), sin las intrusivas.",
  },
};

export function moduleLabel(name: string): string {
  return MODULES[name]?.label ?? name;
}

export const END_REASONS: Record<string, string> = {
  normal: "Terminó de evaluar todo.",
  limit_reached: "Se alcanzó un límite (peticiones o tiempo): lo no evaluado conserva su estado.",
  cancelled_by_user: "La cancelaste.",
  verification_invalid:
    "Antes de empezar, la verificación de propiedad ya no valía: verifica el proyecto de nuevo.",
  worker_lost: "El motor dejó de responder a mitad de la ejecución.",
  lost_in_queue: "La ejecución se perdió en la cola.",
  error: "El motor encontró un error.",
};
