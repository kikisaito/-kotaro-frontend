import { defaultDeps } from "@/server/bff/deps";
import { lookupSession } from "@/server/bff/forward";
import { logRequest } from "@/server/bff/log";
import { requestIdFrom } from "@/server/bff/problem";
import { getSession, login, logout } from "@/server/bff/session";
import { clientContext } from "@/server/bff/upstream";

// GET: estado de la sesión y token CSRF · POST: entrar · DELETE: salir.
export const dynamic = "force-dynamic";

const OPS = { GET: "session", POST: "login", DELETE: "logout" } as const;

async function logged(req: Request, run: (req: Request) => Promise<Response>): Promise<Response> {
  const deps = defaultDeps();
  const started = performance.now();
  const user = (await lookupSession(req, deps)).session?.user.id;
  const res = await run(req);
  const requestId = res.headers.get("x-request-id") ?? requestIdFrom(req.headers);
  if (req.method !== "GET") {
    logRequest({
      request_id: requestId,
      op: OPS[req.method as keyof typeof OPS] ?? "session",
      method: req.method,
      status: res.status,
      duration_ms: Math.round(performance.now() - started),
      user:
        user ??
        (res.ok && req.method === "POST" ? (await lookupSession(req, deps)).session?.user.id : undefined),
      ip: clientContext(req.headers, deps.config.trustProxy, requestId).clientIp,
      code: res.headers.get("x-kotaro-problem") ?? undefined,
    });
  }
  return res;
}

export function GET(req: Request) {
  return getSession(req, defaultDeps());
}

export function POST(req: Request) {
  return logged(req, (r) => login(r, defaultDeps()));
}

export function DELETE(req: Request) {
  return logged(req, (r) => logout(r, defaultDeps()));
}
