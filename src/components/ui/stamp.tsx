import { cn } from "./cn";

// El sello: marca un paso del recorrido como hecho, pendiente o bloqueado.
// Es la única pieza con personalidad propia del sistema; su animación solo corre
// cuando el paso acaba de completarse (`fresh`) y respeta prefers-reduced-motion.

export type StampState = "done" | "todo" | "blocked" | "current";

const LABEL: Record<StampState, string> = {
  done: "Hecho",
  todo: "Pendiente",
  blocked: "Bloqueado",
  current: "En curso",
};

export function Stamp({
  state,
  fresh = false,
  className,
}: {
  state: StampState;
  fresh?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 min-w-[4.75rem] items-center justify-center rounded-[4px] border-2 px-1.5",
        "text-xs font-bold tracking-wide",
        state === "done" && "border-stamp text-stamp -rotate-2",
        state === "current" && "border-stamp bg-stamp text-stamp-ink",
        state === "todo" && "border-line-strong text-ink-soft border-dashed",
        state === "blocked" && "border-warn text-warn",
        fresh && state === "done" && "animate-[stamp-press_420ms_ease-out_both]",
        className,
      )}
    >
      {LABEL[state]}
    </span>
  );
}
