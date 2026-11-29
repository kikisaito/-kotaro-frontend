"use client";

import { useState } from "react";
import { cn } from "./cn";

// Código y evidencia. Lo que viene de la API auditada es texto no confiable: se
// muestra como texto (React lo escapa), con un tope visible y «ver todo».

export function CopyButton({ value, label = "Copiar" }: { value: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="border-line-strong hover:bg-surface-2 rounded-[var(--radius-control)] border px-2 py-0.5 text-sm font-semibold"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          setDone(false);
        }
      }}
    >
      <span aria-live="polite">{done ? "Copiado" : label}</span>
    </button>
  );
}

export function CodeBlock({
  value,
  label,
  copy = true,
  limit = 4000,
  className,
}: {
  value: string;
  /** Nombre accesible del bloque (qué contiene). */
  label: string;
  copy?: boolean;
  limit?: number;
  className?: string;
}) {
  const [all, setAll] = useState(false);
  const long = value.length > limit;
  const shown = all || !long ? value : value.slice(0, limit);
  return (
    <figure className={cn("border-line bg-surface-2 rounded-[var(--radius-panel)] border", className)}>
      <figcaption className="border-line text-ink-soft flex items-center justify-between gap-2 border-b px-3 py-1.5 text-sm">
        <span>{label}</span>
        {copy ? <CopyButton value={value} /> : null}
      </figcaption>
      <pre
        tabIndex={0}
        aria-label={label}
        className="max-h-96 overflow-auto p-3 text-sm break-all whitespace-pre-wrap"
      >
        {shown}
        {long && !all ? "…" : null}
      </pre>
      {long ? (
        <button
          type="button"
          onClick={() => setAll((v) => !v)}
          className="text-stamp border-line w-full border-t px-3 py-1.5 text-left text-sm font-semibold"
        >
          {all ? "Ver menos" : `Ver todo (${value.length.toLocaleString("es-MX")} caracteres)`}
        </button>
      ) : null}
    </figure>
  );
}

/** Método HTTP + ruta, el vocabulario propio del producto. */
export function Endpoint({ method, path }: { method: string; path: string }) {
  return (
    <span className="inline-flex items-baseline gap-2 font-mono text-sm break-all">
      <span className="text-stamp font-bold">{method.toUpperCase()}</span>
      <span>{path}</span>
    </span>
  );
}
