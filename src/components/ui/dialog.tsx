"use client";

import * as AlertDialog from "@radix-ui/react-alert-dialog";
import * as RDialog from "@radix-ui/react-dialog";
import { useState, type ReactNode } from "react";
import { Button } from "./button";
import { cn } from "./cn";
import { TextField } from "./field";

// Diálogos sobre Radix: foco atrapado, Escape para cerrar, título y descripción
// anunciados. Radix pone sus estilos con el DOM (no con atributos style del HTML),
// así que la CSP sin 'unsafe-inline' no los bloquea.

const overlay = "fixed inset-0 z-40 bg-ink/40";
const panel = cn(
  "fixed top-1/2 left-1/2 z-50 w-[min(34rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2",
  "max-h-[calc(100vh-2rem)] overflow-auto rounded-[var(--radius-panel)] border border-line bg-surface p-6",
  "shadow-[0_12px_40px_-12px_rgb(20_32_43/0.35)]",
);

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  trigger,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  trigger?: ReactNode;
}) {
  return (
    <RDialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger ? <RDialog.Trigger asChild>{trigger}</RDialog.Trigger> : null}
      <RDialog.Portal>
        <RDialog.Overlay className={overlay} />
        <RDialog.Content className={panel}>
          <RDialog.Title className="mb-1 text-xl font-bold">{title}</RDialog.Title>
          {description ? (
            <RDialog.Description className="text-ink-soft mb-4">{description}</RDialog.Description>
          ) : (
            <RDialog.Description className="sr-only">{title}</RDialog.Description>
          )}
          {children}
          <RDialog.Close asChild>
            <button
              type="button"
              className="text-ink-soft hover:bg-surface-2 absolute top-3 right-3 rounded-[var(--radius-control)] px-2 py-1 text-sm"
            >
              Cerrar
            </button>
          </RDialog.Close>
        </RDialog.Content>
      </RDialog.Portal>
    </RDialog.Root>
  );
}

/**
 * Confirmación de una acción que no se puede deshacer: hay que escribir el texto
 * exacto (el nombre del proyecto, el usuario) para habilitar el botón.
 */
export function ConfirmDanger({
  title,
  description,
  confirmText,
  actionLabel,
  onConfirm,
  trigger,
  busy,
  error,
}: {
  title: ReactNode;
  description: ReactNode;
  /** Lo que hay que escribir. Sin él, basta con confirmar. */
  confirmText?: string;
  actionLabel: string;
  onConfirm: (typed: string) => void | Promise<void>;
  trigger: ReactNode;
  busy?: boolean;
  error?: string;
}) {
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState(false);
  const ready = confirmText === undefined || typed === confirmText;
  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setTyped("");
      }}
    >
      <AlertDialog.Trigger asChild>{trigger}</AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={overlay} />
        <AlertDialog.Content className={panel}>
          <AlertDialog.Title className="mb-1 text-xl font-bold">{title}</AlertDialog.Title>
          <AlertDialog.Description className="text-ink-soft mb-4">{description}</AlertDialog.Description>
          <form
            className="flex flex-col gap-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (ready && !busy) await onConfirm(typed);
            }}
          >
            {confirmText !== undefined ? (
              <TextField
                label={
                  <>
                    Escribe <code className="bg-surface-2 rounded px-1">{confirmText}</code> para confirmar
                  </>
                }
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                autoComplete="off"
                spellCheck={false}
                error={error}
              />
            ) : error ? (
              <p role="alert" className="text-danger font-semibold">
                {error}
              </p>
            ) : null}
            <div className="flex justify-end gap-2">
              <AlertDialog.Cancel asChild>
                <Button variant="secondary">Cancelar</Button>
              </AlertDialog.Cancel>
              <Button type="submit" variant="danger" disabled={!ready} busy={busy}>
                {actionLabel}
              </Button>
            </div>
          </form>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
