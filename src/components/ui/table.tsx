import type { ReactNode, ThHTMLAttributes, TdHTMLAttributes } from "react";
import { cn } from "./cn";

// Tablas reales (con <th scope>), legibles con lector de pantalla. Con mucho
// contenido se desplazan dentro de su propio marco, nunca la página entera.

export function Table({
  caption,
  children,
  className,
}: {
  caption: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label={typeof caption === "string" ? caption : undefined}
      className={cn("border-line overflow-x-auto rounded-[var(--radius-panel)] border", className)}
    >
      <table className="bg-surface w-full border-collapse text-left">
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

export const THead = ({ children }: { children: ReactNode }) => (
  <thead className="bg-surface-2 text-sm">{children}</thead>
);

export function Th({ className, ...rest }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th scope="col" className={cn("border-line border-b px-3 py-2 font-semibold", className)} {...rest} />
  );
}

export function Td({ className, ...rest }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn("border-line border-b px-3 py-2.5 align-top", className)} {...rest} />;
}

/** Cabecera ordenable: el estado del orden se anuncia con aria-sort. */
export function SortTh({
  children,
  dir,
  onSort,
}: {
  children: ReactNode;
  dir: "ascending" | "descending" | undefined;
  onSort: () => void;
}) {
  return (
    <Th aria-sort={dir ?? "none"}>
      <button type="button" onClick={onSort} className="inline-flex items-center gap-1 font-semibold">
        {children}
        <span aria-hidden="true" className="text-ink-soft">
          {dir === "ascending" ? "▲" : dir === "descending" ? "▼" : "↕"}
        </span>
      </button>
    </Th>
  );
}
