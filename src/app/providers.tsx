"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { setNonce } from "get-nonce";
import { useState, type ReactNode } from "react";
import { SessionProvider, type SessionUser } from "@/components/session";
import { ToastProvider } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { makeQueryClient } from "@/lib/api/query";

let documentNonceSet = false;

/**
 * Los diálogos de Radix bloquean el scroll con react-remove-scroll, que inyecta una
 * etiqueta <style>; sin el nonce la CSP la bloquea, y get-nonce se lo da. Solo el
 * primero: es el del documento. Un router.refresh() vuelve a renderizar el layout con
 * el nonce de otra petición, que la CSP del documento no reconoce.
 */
function adoptDocumentNonce(nonce: string | undefined) {
  if (typeof window === "undefined" || !nonce || documentNonceSet) return;
  setNonce(nonce);
  documentNonceSet = true;
}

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
  adoptDocumentNonce(nonce);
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
