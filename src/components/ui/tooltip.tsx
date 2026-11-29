"use client";

import * as RT from "@radix-ui/react-tooltip";
import type { ReactNode } from "react";

export const TooltipProvider = ({ children }: { children: ReactNode }) => (
  <RT.Provider delayDuration={300}>{children}</RT.Provider>
);

/** Información complementaria. Nunca lo único que explica algo: también está en el texto o el aria-label. */
export function Tooltip({ content, children }: { content: ReactNode; children: ReactNode }) {
  return (
    <RT.Root>
      <RT.Trigger asChild>{children}</RT.Trigger>
      <RT.Portal>
        <RT.Content
          sideOffset={6}
          className="bg-ink text-paper z-50 max-w-72 rounded-[var(--radius-control)] px-2.5 py-1.5 text-sm"
        >
          {content}
        </RT.Content>
      </RT.Portal>
    </RT.Root>
  );
}
