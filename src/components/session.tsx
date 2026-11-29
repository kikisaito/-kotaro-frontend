"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { csrfHeaderValue, SESSION_ENDED_EVENT, setCsrfToken } from "@/lib/api/client";
import { ApiError, problemFromResponse } from "@/lib/api/problem";

// La sesión en el navegador: el usuario y el token CSRF, en memoria. Los tokens de
// la API nunca están aquí (ADR-003).

export type SessionUser = {
  id: string;
  username: string;
  role: string;
  mfa_enabled: boolean;
  email?: string;
  created_at?: string;
  terms?: { current_version: string; accepted_version: string | null; accepted: boolean };
  [k: string]: unknown;
};

type View =
  { authenticated: false } | { authenticated: true; user: SessionUser; csrf: string; mfa_session: boolean };

type Ctx = {
  user: SessionUser | undefined;
  mfaSession: boolean;
  ready: boolean;
  signIn: (input: { username: string; password: string; totp?: string }) => Promise<SessionUser>;
  signOut: () => Promise<void>;
  reload: () => Promise<void>;
};

const SessionCtx = createContext<Ctx | undefined>(undefined);

export function useSession(): Ctx {
  const c = useContext(SessionCtx);
  if (!c) throw new Error("useSession fuera de SessionProvider");
  return c;
}

async function fetchView(): Promise<View> {
  const res = await fetch("/bff/session", { cache: "no-store", credentials: "same-origin" });
  if (!res.ok) throw await problemFromResponse(res);
  return (await res.json()) as View;
}

export function SessionProvider({
  children,
  initialUser,
  initialMfa = false,
}: {
  children: ReactNode;
  initialUser?: SessionUser;
  initialMfa?: boolean;
}) {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | undefined>(initialUser);
  const [mfaSession, setMfa] = useState(initialMfa);
  const [ready, setReady] = useState(false);

  const apply = useCallback((v: View) => {
    if (v.authenticated) {
      setCsrfToken(v.csrf);
      setUser(v.user);
      setMfa(v.mfa_session);
    } else {
      setCsrfToken(undefined);
      setUser(undefined);
      setMfa(false);
    }
  }, []);

  const reload = useCallback(async () => {
    try {
      apply(await fetchView());
    } finally {
      setReady(true);
    }
  }, [apply]);

  useEffect(() => {
    void reload();
  }, [reload]);

  // Si el BFF dice que la sesión terminó (reuso, contraseña cambiada, otra pestaña), al login.
  useEffect(() => {
    const onEnded = () => {
      apply({ authenticated: false });
      const here = window.location.pathname + window.location.search;
      router.replace(`/entrar?motivo=sesion&volver=${encodeURIComponent(here)}`);
    };
    window.addEventListener(SESSION_ENDED_EVENT, onEnded);
    return () => window.removeEventListener(SESSION_ENDED_EVENT, onEnded);
  }, [apply, router]);

  const signIn = useCallback<Ctx["signIn"]>(
    async (input) => {
      const res = await fetch("/bff/session", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", "X-Kotaro-CSRF": csrfHeaderValue() },
        body: JSON.stringify(input),
      });
      if (!res.ok) throw await problemFromResponse(res);
      const v = (await res.json()) as View;
      apply(v);
      if (!v.authenticated) throw new ApiError({ status: 500, code: "internal_error", title: "" });
      return v.user;
    },
    [apply],
  );

  const signOut = useCallback(async () => {
    await fetch("/bff/session", {
      method: "DELETE",
      credentials: "same-origin",
      headers: { "X-Kotaro-CSRF": csrfHeaderValue() },
    }).catch(() => undefined);
    apply({ authenticated: false });
    router.replace("/entrar");
    router.refresh();
  }, [apply, router]);

  const value = useMemo(
    () => ({ user, mfaSession, ready, signIn, signOut, reload }),
    [user, mfaSession, ready, signIn, signOut, reload],
  );
  return <SessionCtx.Provider value={value}>{children}</SessionCtx.Provider>;
}
