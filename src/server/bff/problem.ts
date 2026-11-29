import "server-only";

// Errores del propio BFF, en el mismo formato que la API (RFC 9457).

export type BffCode =
  | "not_found"
  | "method_not_allowed"
  | "csrf_failed"
  | "session_expired"
  | "unauthenticated"
  | "payload_too_large"
  | "unsupported_media_type"
  | "bad_request"
  | "unavailable";

const TITLES: Record<BffCode, [number, string]> = {
  not_found: [404, "No encontrado"],
  method_not_allowed: [405, "Método no permitido"],
  csrf_failed: [403, "Petición rechazada (origen no válido)"],
  session_expired: [401, "La sesión terminó"],
  unauthenticated: [401, "Inicia sesión"],
  payload_too_large: [413, "El cuerpo de la petición es demasiado grande"],
  unsupported_media_type: [415, "Tipo de contenido no admitido"],
  bad_request: [400, "Petición inválida"],
  unavailable: [502, "Servicio no disponible"],
};

export function problem(code: BffCode, requestId: string, extra: Record<string, unknown> = {}): Response {
  const [status, title] = TITLES[code];
  const body = {
    type: code === "not_found" ? "about:blank" : `urn:kotaro:problem:${code}`,
    title,
    status,
    code,
    request_id: requestId,
    ...extra,
  };
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/problem+json",
      "Cache-Control": "no-store",
      "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
      "X-Request-ID": requestId,
      "X-Kotaro-Problem": code,
    },
  });
}

/** El id que puso el gateway, si es razonable; si no, uno nuevo. */
export function requestIdFrom(headers: Headers): string {
  const given = headers.get("x-request-id");
  if (given && /^[A-Za-z0-9-]{8,64}$/.test(given)) return given;
  return Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString("hex");
}
