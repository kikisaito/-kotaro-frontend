"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { setNonce } from "get-nonce";
import { useState, type ReactNode } from "react";
import { SessionProvider, type SessionUser } from "@/components/session";
import { ToastProvider } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { makeQueryClient } from "@/lib/api/query";

export function Providers({
  children,
  user,
  mfaSession,
  nonce,
}: {
  children: ReactNode;
  user?: SessionUser;
  mfaSession?: boolean;
  /** El nonce de la CSP de esta petición (ADR-005). */
  nonce?: string;
}) {
  // Los diálogos de Radix bloquean el scroll con react-remove-scroll, que inyecta
  // una etiqueta <style>. Sin el nonce, la CSP la bloquea; get-nonce se lo da.
  // Idempotente, y antes de que se abra cualquier diálogo.
  if (typeof window !== "undefined" && nonce) setNonce(nonce);
  const [client] = useState(makeQueryClient);
  return (
    <QueryClientProvider client={client}>
      <SessionProvider initialUser={user} initialMfa={mfaSession}>
        <TooltipProvider>
          <ToastProvider>{children}</ToastProvider>
        </TooltipProvider>
      </SessionProvider>
    </QueryClientProvider>
  );
}
