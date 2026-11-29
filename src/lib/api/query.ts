import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "./problem";

// Reintentos: solo lo que puede arreglarse solo (red, servicio caído, límite).
// Nunca un 4xx de negocio: repetirlo daría el mismo error (o duplicaría la acción).

const RETRYABLE = new Set(["network_error", "unavailable", "rate_limited", "internal_error"]);

export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (!(error instanceof ApiError)) return failureCount < 1;
  return RETRYABLE.has(error.code) && failureCount < 2;
}

export function retryDelay(attempt: number, error: unknown): number {
  if (error instanceof ApiError && error.retryAfter !== undefined) return error.retryAfter * 1000;
  return Math.min(1000 * 2 ** attempt, 8000);
}

export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: shouldRetry, retryDelay, staleTime: 15_000, refetchOnWindowFocus: true },
      // Las mutaciones no se reintentan solas: el usuario decide.
      mutations: { retry: false },
    },
  });
}
