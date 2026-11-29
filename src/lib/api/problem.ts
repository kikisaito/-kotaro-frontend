// Errores de la API y del BFF (RFC 9457) en un único tipo. Se decide por `code`,
// nunca por `title` (guía del backend §1).

export type FieldError = { field: string; msg: string };

/** Códigos genéricos por estado: un `code` desconocido se trata como el de su estado. */
export function genericCode(status: number): string {
  if (status === 0) return "network_error";
  if (status === 400) return "bad_request";
  if (status === 401) return "unauthenticated";
  if (status === 403) return "forbidden";
  if (status === 404) return "not_found";
  if (status === 409) return "conflict";
  if (status === 413) return "payload_too_large";
  if (status === 415) return "unsupported_media_type";
  if (status === 422) return "validation_error";
  if (status === 429) return "rate_limited";
  if (status >= 500) return "unavailable";
  return "bad_request";
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly title: string;
  readonly requestId: string | undefined;
  readonly errors: readonly FieldError[];
  /** Segundos de Retry-After, si los hay. */
  readonly retryAfter: number | undefined;
  /** El cuerpo completo: current_version, current_status, reason, found, available… */
  readonly details: Readonly<Record<string, unknown>>;

  constructor(init: {
    status: number;
    code: string;
    title: string;
    requestId?: string;
    errors?: FieldError[];
    retryAfter?: number;
    details?: Record<string, unknown>;
  }) {
    super(`${init.status} ${init.code}`);
    this.name = "ApiError";
    this.status = init.status;
    this.code = init.code;
    this.title = init.title;
    this.requestId = init.requestId;
    this.errors = init.errors ?? [];
    this.retryAfter = init.retryAfter;
    this.details = init.details ?? {};
  }

  /** Un campo del cuerpo como texto, si lo es. */
  detail(name: string): string | undefined {
    const v = this.details[name];
    return typeof v === "string" ? v : undefined;
  }
}

function parseRetryAfter(v: string | null): number | undefined {
  if (!v) return undefined;
  const n = Number(v);
  if (Number.isFinite(n) && n >= 0) return Math.min(Math.ceil(n), 24 * 3600);
  const date = Date.parse(v);
  return Number.isFinite(date) ? Math.max(0, Math.ceil((date - Date.now()) / 1000)) : undefined;
}

function fieldErrors(v: unknown): FieldError[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((e): e is Record<string, unknown> => typeof e === "object" && e !== null)
    .map((e) => ({ field: String(e.field ?? ""), msg: String(e.msg ?? "") }));
}

/** Construye el ApiError de una respuesta que no es 2xx, sea cual sea su cuerpo. */
export async function problemFromResponse(res: Response): Promise<ApiError> {
  let body: Record<string, unknown> = {};
  try {
    const parsed: unknown = await res.clone().json();
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
      body = parsed as Record<string, unknown>;
    }
  } catch {
    // Cuerpo no JSON (un 502 de un proxy, HTML…): se queda el genérico.
  }
  const code =
    typeof body.code === "string" && /^[a-z][a-z0-9_]{1,63}$/.test(body.code)
      ? body.code
      : genericCode(res.status);
  return new ApiError({
    status: res.status,
    code,
    title: typeof body.title === "string" ? body.title : res.statusText,
    requestId:
      (typeof body.request_id === "string" ? body.request_id : undefined) ??
      res.headers.get("x-request-id") ??
      undefined,
    errors: fieldErrors(body.errors),
    retryAfter: parseRetryAfter(res.headers.get("retry-after")),
    details: body,
  });
}

export function networkError(): ApiError {
  return new ApiError({ status: 0, code: "network_error", title: "Sin conexión" });
}
