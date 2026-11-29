"use client";

import Link from "@/components/ui/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui/cn";
import { Stamp, type StampState } from "@/components/ui/stamp";

// El recorrido del proyecto: una secuencia real (cada paso necesita el anterior),
// por eso va numerado. Cada paso lleva su sello de estado.

export type RailStep = {
  slug: string;
  label: string;
  state: StampState;
  /** Por qué está bloqueado o qué falta, dicho en una línea. */
  note?: string;
};

export function ProjectRail({
  projectId,
  name,
  steps,
}: {
  projectId: string;
  name: string;
  steps: RailStep[];
}) {
  const path = usePathname();
  const base = `/proyectos/${projectId}`;
  return (
    <nav aria-label={`Pasos del proyecto ${name}`} className="lg:sticky lg:top-6">
      <Link
        href={base}
        aria-current={path === base ? "page" : undefined}
        className={cn(
          "mb-3 block truncate rounded-[var(--radius-control)] px-2 py-1 text-lg font-bold",
          path === base && "bg-stamp-wash",
        )}
      >
        {name}
      </Link>
      <ol className="flex flex-col gap-1">
        {steps.map((s, i) => {
          const href = `${base}/${s.slug}`;
          const active = path === href || path.startsWith(`${href}/`);
          return (
            <li key={s.slug}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "grid grid-cols-[1.5rem_1fr_auto] items-center gap-x-2 rounded-[var(--radius-control)] px-2 py-2",
                  active ? "bg-stamp-wash" : "hover:bg-surface-2",
                )}
              >
                <span className="text-ink-soft font-mono text-sm tabular-nums">{i + 1}</span>
                <span className="font-semibold">{s.label}</span>
                <Stamp state={s.state} />
                {s.note ? (
                  <span className="text-ink-soft col-start-2 col-end-4 text-sm">{s.note}</span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
