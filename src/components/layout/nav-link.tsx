"use client";

import Link from "@/components/ui/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/components/ui/cn";

/** Enlace de navegación que marca la sección actual (aria-current). */
export function NavLink({
  href,
  children,
  exact = false,
}: {
  href: string;
  children: ReactNode;
  exact?: boolean;
}) {
  const path = usePathname();
  const active = exact ? path === href : path === href || path.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "rounded-[var(--radius-control)] px-3 py-1.5 font-semibold",
        active ? "bg-stamp-wash text-ink" : "text-ink-soft hover:bg-surface-2 hover:text-ink",
      )}
    >
      {children}
    </Link>
  );
}
