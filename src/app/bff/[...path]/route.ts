import { defaultDeps } from "@/server/bff/deps";
import { handleBff } from "@/server/bff/forward";

// Reenvío de las operaciones del contrato a la API (lista blanca, ADR-004).
export const dynamic = "force-dynamic";

function handler(req: Request) {
  return handleBff(req, defaultDeps());
}

export { handler as GET, handler as POST, handler as PUT, handler as PATCH, handler as DELETE };
