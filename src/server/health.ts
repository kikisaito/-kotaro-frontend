import "server-only";
import { serverConfig } from "./config";

// Estado de la API para la página provisional de la fase 0 (getHealth y getReady).
// La fase 1 reemplaza estas llamadas por el cliente generado del contrato.

export type ApiStatus =
  | { ok: true; version: string; labMode: boolean; ready: boolean }
  | { ok: false; reason: "unreachable" | "bad_response" };

const TIMEOUT_MS = 3000;

type Fetcher = typeof fetch;

async function getJson(fetcher: Fetcher, path: string): Promise<{ status: number; body: unknown }> {
  const url = new URL(path, serverConfig().apiUrl);
  const res = await fetcher(url, {
    headers: { Accept: "application/json" },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

export async function apiStatus(fetcher: Fetcher = fetch): Promise<ApiStatus> {
  try {
    const health = await getJson(fetcher, "/health");
    const b = health.body;
    // Tolerante: ignora campos que no conoce (regla D2) y exige solo los que usa.
    if (health.status !== 200 || !isRecord(b) || typeof b.version !== "string") {
      return { ok: false, reason: "bad_response" };
    }
    const ready = await getJson(fetcher, "/health/ready").catch(() => ({ status: 0, body: null }));
    return { ok: true, version: b.version, labMode: b.lab_mode === true, ready: ready.status === 200 };
  } catch {
    return { ok: false, reason: "unreachable" };
  }
}
