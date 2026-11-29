"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "./cn";

// Pestañas accesibles (patrón de WAI-ARIA: flechas, Inicio y Fin; solo la pestaña
// activa está en el orden de Tab). Propias y no de Radix: las de Radix escriben
// atributos style en el HTML del servidor, que la CSP sin 'unsafe-inline' bloquea.

type Tab = { value: string; label: ReactNode; content: ReactNode };

export function Tabs({
  label,
  tabs,
  defaultValue,
  value,
  onValueChange,
}: {
  label: string;
  tabs: Tab[];
  defaultValue?: string;
  value?: string;
  onValueChange?: (v: string) => void;
}) {
  const id = useId();
  const [own, setOwn] = useState(defaultValue ?? tabs[0]?.value);
  const current = value ?? own;
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const select = (v: string, i: number) => {
    if (value === undefined) setOwn(v);
    onValueChange?.(v);
    refs.current[i]?.focus();
  };

  const onKey = (e: KeyboardEvent, i: number) => {
    const last = tabs.length - 1;
    const moves: Record<string, number> = {
      ArrowRight: i === last ? 0 : i + 1,
      ArrowLeft: i === 0 ? last : i - 1,
      Home: 0,
      End: last,
    };
    const to = moves[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const t = tabs[to];
    if (t) select(t.value, to);
  };

  return (
    <div>
      <div role="tablist" aria-label={label} className="border-line mb-4 flex gap-1 overflow-x-auto border-b">
        {tabs.map((t, i) => {
          const active = t.value === current;
          return (
            <button
              key={t.value}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${t.value}`}
              aria-selected={active}
              aria-controls={`${id}-panel-${t.value}`}
              tabIndex={active ? 0 : -1}
              onClick={() => select(t.value, i)}
              onKeyDown={(e) => onKey(e, i)}
              className={cn(
                "-mb-px border-b-2 px-3 py-2 font-semibold whitespace-nowrap",
                active ? "border-stamp text-ink" : "text-ink-soft hover:text-ink border-transparent",
              )}
            >
              {t.label}
            </button>
          );
        })}
      </div>
      {tabs.map((t) => (
        <div
          key={t.value}
          role="tabpanel"
          id={`${id}-panel-${t.value}`}
          aria-labelledby={`${id}-tab-${t.value}`}
          hidden={t.value !== current}
          tabIndex={0}
        >
          {t.content}
        </div>
      ))}
    </div>
  );
}
