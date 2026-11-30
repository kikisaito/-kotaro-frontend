import "server-only";

// Configuración del servidor (BFF). Nada de esto llega al navegador: no hay
// variables NEXT_PUBLIC_* en este proyecto.

export type ServerConfig = {
  /** La API, por la red interna (ADR-002). */
  apiUrl: URL;
  /** Origen público del frontend: las peticiones que cambian algo deben venir de aquí (CSRF). */
  publicOrigin: string;
  /** Clave de la firma de la cookie de sesión (≥ 32 bytes). */
  sessionSecret: string;
  /**
   * Confiar en X-Forwarded-For de la petición entrante (lo pone el gateway). Solo
   * con el frontend detrás del gateway: si no, un cliente podría falsear su IP.
   */
  trustProxy: boolean;
  /**
   * Con la API en otra red (Vercel → Railway), la API ve las IPs de Vercel. Con esta
   * clave (la BFF_CLIENT_IP_KEY de la API) el BFF le manda la IP del usuario en una
   * cabecera firmada. Sin ella, la IP va en X-Forwarded-For (detrás del gateway).
   */
  apiClientIpKey: string | undefined;
  /** Caducidad de la sesión por inactividad y absoluta (ADR-003). */
  idleTtlMs: number;
  absoluteTtlMs: number;
};

export function parseApiUrl(raw: string | undefined): URL {
  if (!raw) throw new Error("Falta KOTARO_API_URL (por ejemplo http://platform-api:8000)");
  const url = new URL(raw);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("KOTARO_API_URL debe ser http o https");
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new Error("KOTARO_API_URL no admite credenciales, query ni fragmento");
  }
  return url;
}

export function parseOrigin(raw: string | undefined): string {
  if (!raw) throw new Error("Falta PUBLIC_ORIGIN (por ejemplo https://localhost:9444)");
  const url = new URL(raw);
  if (url.origin !== raw.replace(/\/$/, "")) throw new Error("PUBLIC_ORIGIN debe ser solo un origen");
  return url.origin;
}

let devSecret: string | undefined;

export function parseSessionSecret(raw: string | undefined, env: string | undefined): string {
  if (raw && raw.length >= 32) return raw;
  if (raw) throw new Error("SESSION_SECRET debe tener al menos 32 caracteres");
  if (env === "production") throw new Error("Falta SESSION_SECRET");
  // En desarrollo, uno aleatorio por proceso: las sesiones no sobreviven a un reinicio.
  devSecret ??= Buffer.from(crypto.getRandomValues(new Uint8Array(48))).toString("base64");
  return devSecret;
}

function minutes(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  return (Number.isFinite(n) && n > 0 ? n : fallback) * 60_000;
}

export function parseClientIpKey(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  if (raw.length < 32) throw new Error("KOTARO_API_CLIENT_IP_KEY debe tener al menos 32 caracteres");
  return raw;
}

let cached: ServerConfig | undefined;

export function serverConfig(): ServerConfig {
  cached ??= {
    apiUrl: parseApiUrl(process.env.KOTARO_API_URL),
    publicOrigin: parseOrigin(process.env.PUBLIC_ORIGIN ?? "http://localhost:3000"),
    sessionSecret: parseSessionSecret(process.env.SESSION_SECRET, process.env.NODE_ENV),
    trustProxy: process.env.TRUST_PROXY === "1",
    apiClientIpKey: parseClientIpKey(process.env.KOTARO_API_CLIENT_IP_KEY),
    idleTtlMs: minutes(process.env.SESSION_IDLE_MINUTES, 30),
    absoluteTtlMs: minutes(process.env.SESSION_ABSOLUTE_MINUTES, 12 * 60),
  };
  return cached;
}

/** Solo para las pruebas. */
export function resetServerConfig(): void {
  cached = undefined;
}
