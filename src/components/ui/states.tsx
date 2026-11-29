"use client";

import { useEffect, useState, type ReactNode } from "react";
import { errorMessage } from "@/i18n/errors";
import { formatDuration } from "@/lib/format";
import { ApiError } from "@/lib/api/problem";
import { Button, Spinner } from "./button";
import { cn } from "./cn";
import { CopyButton } from "./code";

// Los cuatro estados de toda pantalla (plan §5): cargando, vacío, error y con datos.

export function Loading({ label = "Cargando…", rows = 3 }: { label?: string; rows?: number }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-3">
      <span className="text-ink-soft flex items-center gap-2 text-sm">
        <Spinner />
        {label}
      </span>
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          aria-hidden="true"
          className="bg-surface-2 h-10 animate-pulse rounded-[var(--radius-control)]"
        />
      ))}
    </div>
  );
}

export function Empty({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="border-line-strong flex flex-col items-start gap-3 rounded-[var(--radius-panel)] border border-dashed p-6">
      <h2 className="text-lg font-bold">{title}</h2>
      {children ? <div className="text-ink-soft max-w-prose">{children}</div> : null}
      {action}
    </div>
  );
}

/**
 * Cuenta atrás de Retry-After: el botón vuelve cuando se puede reintentar.
 * La espera se fija al montar; para otra espera, otro `key` en el componente.
 */
export function useCountdown(seconds: number | undefined): number {
  const [left, setLeft] = useState(seconds ?? 0);
  useEffect(() => {
    if (!seconds) return;
    const deadline = Date.now() + seconds * 1000;
    const t = setInterval(() => {
      const rest = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setLeft(rest);
      if (rest === 0) clearInterval(t);
    }, 1000);
    return () => clearInterval(t);
  }, [seconds]);
  return left;
}

export function RequestRef({ id }: { id: string | undefined }) {
  if (!id) return null;
  return (
    <span className="text-ink-soft inline-flex flex-wrap items-center gap-2 text-sm">
      Referencia <code className="bg-surface-2 rounded px-1.5 py-0.5 break-all">{id}</code>
      <CopyButton value={id} label="Copiar referencia" />
    </span>
  );
}

function toApiError(error: unknown): ApiError {
  return error instanceof ApiError ? error : new ApiError({ status: 0, code: "network_error", title: "" });
}

/**
 * Error de una pantalla o de un formulario: el mensaje por `code`, el request_id
 * copiable y, si se puede, reintentar (tras la espera de Retry-After).
 */
export function ErrorState({
  error,
  onRetry,
  children,
  compact,
}: {
  error: unknown;
  onRetry?: () => void;
  children?: ReactNode;
  compact?: boolean;
}) {
  const e = toApiError(error);
  // Un error nuevo (otra referencia u otra espera) reinicia la cuenta atrás.
  return (
    <ErrorBody key={`${e.requestId ?? ""}:${e.retryAfter ?? ""}`} e={e} onRetry={onRetry} compact={compact}>
      {children}
    </ErrorBody>
  );
}

function ErrorBody({
  e,
  onRetry,
  children,
  compact,
}: {
  e: ApiError;
  onRetry?: () => void;
  children?: ReactNode;
  compact?: boolean;
}) {
  const left = useCountdown(e.retryAfter);
  return (
    <div
      role="alert"
      className={cn(
        "border-danger bg-danger-wash flex flex-col gap-2 rounded-[var(--radius-panel)] border-l-4",
        compact ? "p-3" : "p-5",
      )}
    >
      <p className="text-danger font-bold">{errorMessage(e.code, e.status)}</p>
      {children}
      {left > 0 ? <p className="text-sm">Podrás volver a intentarlo en {formatDuration(left)}.</p> : null}
      <div className="flex flex-wrap items-center gap-3">
        {onRetry ? (
          <Button size="sm" onClick={onRetry} disabled={left > 0}>
            Reintentar
          </Button>
        ) : null}
        <RequestRef id={e.requestId} />
      </div>
    </div>
  );
}

export function Notice({
  tone = "neutral",
  title,
  children,
}: {
  tone?: "neutral" | "warn" | "ok" | "danger";
  title?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius-panel)] border-l-4 p-4",
        tone === "neutral" && "border-stamp bg-stamp-wash",
        tone === "warn" && "border-warn bg-warn-wash",
        tone === "ok" && "border-ok bg-ok-wash",
        tone === "danger" && "border-danger bg-danger-wash",
      )}
    >
      {title ? <p className="mb-1 font-bold">{title}</p> : null}
      <div className="max-w-prose">{children}</div>
    </div>
  );
}

export function Progress({ value, label }: { value: number; label: string }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between text-sm">
        <span>{label}</span>
        <span className="font-semibold tabular-nums">{v} %</span>
      </div>
      <progress
        value={v}
        max={100}
        aria-label={label}
        className="[&::-webkit-progress-bar]:bg-surface-2 [&::-webkit-progress-value]:bg-stamp [&::-moz-progress-bar]:bg-stamp h-2.5 w-full overflow-hidden rounded-full"
      />
    </div>
  );
}
