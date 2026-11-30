import { defaultDeps } from "@/server/bff/deps";
import { handleBff } from "@/server/bff/forward";

// Reenvío de las operaciones del contrato a la API (lista blanca, ADR-004).
export const dynamic = "force-dynamic";
// En Vercel, el progreso en vivo (SSE) dura hasta 5 min por conexión (la API pide
// reconectar a los 5 min; si se corta antes, el navegador pasa a sondear).
export const maxDuration = 300;

function handler(req: Request) {
  return handleBff(req, defaultDeps());
}

export { handler as GET, handler as POST, handler as PUT, handler as PATCH, handler as DELETE };
