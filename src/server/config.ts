import "server-only";

// Configuración del servidor (BFF). Nada de esto llega al navegador: no hay
// variables NEXT_PUBLIC_* en este proyecto.

export type ServerConfig = { apiUrl: URL };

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

export function serverConfig(): ServerConfig {
  return { apiUrl: parseApiUrl(process.env.KOTARO_API_URL) };
}
