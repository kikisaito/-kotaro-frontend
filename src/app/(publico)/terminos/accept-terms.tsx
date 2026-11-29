"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSession } from "@/components/session";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/field";
import { ErrorState } from "@/components/ui/states";
import { api, ApiError } from "@/lib/api/client";

export function AcceptTerms({ version, returnTo }: { version: string; returnTo: string }) {
  const router = useRouter();
  const { reload } = useSession();
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();

  async function accept() {
    setBusy(true);
    setError(undefined);
    try {
      await api.POST("/me/terms", { body: { version } });
      await reload();
      router.replace(returnTo);
      router.refresh();
    } catch (e) {
      // Si la versión cambió mientras leía, se recarga la página con la nueva.
      if (e instanceof ApiError && e.code === "terms_outdated") router.refresh();
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="border-line bg-surface flex flex-col gap-4 rounded-[var(--radius-panel)] border p-5">
      <Checkbox
        label="Usaré Kotaro solo sobre APIs propias o con permiso para probarlas"
        checked={checked}
        onChange={(e) => setChecked(e.target.checked)}
      />
      {error ? <ErrorState error={error} compact /> : null}
      <Button variant="primary" onClick={accept} disabled={!checked} busy={busy}>
        Aceptar los términos
      </Button>
    </div>
  );
}
