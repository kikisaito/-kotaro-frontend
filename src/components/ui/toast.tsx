"use client";

import * as RT from "@radix-ui/react-toast";
import {
  createContext,
  useCallback,
  useContext,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { cn } from "./cn";

// Avisos breves tras una acción («Proyecto creado»). El nombre de la acción es el
// mismo que el del botón que la lanzó.

type Toast = { id: number; title: string; description?: string; tone: "ok" | "danger" | "neutral" };
type Push = (t: Omit<Toast, "id">) => void;

const Ctx = createContext<Push>(() => undefined);

export function useToast(): Push {
  return useContext(Ctx);
}

let seq = 0;

const noop = () => () => undefined;
/** true solo en el navegador: el visor de Radix escribe un atributo style que la CSP bloquearía en el HTML del servidor. */
const useMounted = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

export function ToastProvider({ children }: { children: ReactNode }) {
  const mounted = useMounted();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback<Push>((t) => setToasts((all) => [...all.slice(-3), { ...t, id: ++seq }]), []);
  return (
    <Ctx.Provider value={push}>
      <RT.Provider swipeDirection="right" duration={5000} label="Avisos">
        {children}
        {toasts.map((t) => (
          <RT.Root
            key={t.id}
            onOpenChange={(open) => !open && setToasts((all) => all.filter((x) => x.id !== t.id))}
            className={cn(
              "border-line bg-surface rounded-[var(--radius-panel)] border border-l-4 p-3 shadow-[0_8px_28px_-10px_rgb(20_32_43/0.3)]",
              t.tone === "ok" && "border-l-ok",
              t.tone === "danger" && "border-l-danger",
              t.tone === "neutral" && "border-l-stamp",
            )}
          >
            <RT.Title className="font-semibold">{t.title}</RT.Title>
            {t.description ? (
              <RT.Description className="text-ink-soft text-sm">{t.description}</RT.Description>
            ) : null}
            <RT.Close className="text-ink-soft absolute top-2 right-2 text-sm" aria-label="Cerrar aviso">
              ×
            </RT.Close>
          </RT.Root>
        ))}
        {mounted ? (
          <RT.Viewport
            label="Avisos ({hotkey})"
            className="fixed right-4 bottom-4 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2 outline-none"
          />
        ) : null}
      </RT.Provider>
    </Ctx.Provider>
  );
}
