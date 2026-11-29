// Cabeceras de seguridad del frontend (ADR-005).
//
// La CSP lleva un nonce nuevo en cada petición: Next lo lee de la cabecera de la
// petición y lo pone en sus propios <script> y <style>. Sin 'unsafe-inline' en
// ningún modo; 'unsafe-eval' solo en `next dev` (React lo usa para reconstruir
// las pilas de error) y nunca en el build de producción.

export type CspOptions = { nonce: string; dev: boolean };

const NONCE_RE = /^[A-Za-z0-9+/=_-]{16,}$/;

export function buildCsp({ nonce, dev }: CspOptions): string {
  if (!NONCE_RE.test(nonce)) {
    throw new Error("nonce inválido");
  }
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": [`'nonce-${nonce}'`, "'strict-dynamic'", ...(dev ? ["'unsafe-eval'"] : [])],
    "style-src": ["'self'", `'nonce-${nonce}'`],
    "img-src": ["'self'", "data:"],
    "font-src": ["'self'"],
    "connect-src": ["'self'"],
    "frame-src": ["'self'"],
    "worker-src": ["'self'"],
    "manifest-src": ["'self'"],
    "media-src": ["'none'"],
    "object-src": ["'none'"],
    "base-uri": ["'none'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  const parts = Object.entries(directives).map(([k, v]) => `${k} ${v.join(" ")}`);
  // En desarrollo se sirve por http://localhost:3000: forzar https rompería la página.
  if (!dev) parts.push("upgrade-insecure-requests");
  return parts.join("; ");
}

/** 128 bits aleatorios en base64: imposible de adivinar, distinto en cada petición. */
export function newNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

/**
 * Cabeceras fijas para todas las respuestas, incluidos los estáticos de /_next.
 * Son las mismas que pone el gateway de la plataforma (nginx/platform.conf del
 * backend), para que el frontend esté protegido aunque se llegue a él sin el gateway.
 */
export const STATIC_SECURITY_HEADERS: ReadonlyArray<{ key: string; value: string }> = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value: "accelerometer=(), camera=(), geolocation=(), microphone=(), payment=(), usb=()",
  },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
];
