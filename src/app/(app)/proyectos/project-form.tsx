"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, type ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { TextArea, TextField } from "@/components/ui/field";
import { ErrorState, Notice } from "@/components/ui/states";
import { errorMessage } from "@/i18n/errors";
import { DESTINATION_REASONS, reasonText } from "@/i18n/reasons";
import { ApiError } from "@/lib/api/problem";
import { applyFieldErrors } from "@/lib/forms";

// Formulario de proyecto (alta y edición). Límites de ProjectIn; la API decide si
// la URL es un destino permitido (destination_not_allowed, con su reason).

const schema = z.object({
  name: z.string().trim().min(1, "Ponle un nombre.").max(100, "Como mucho 100 caracteres."),
  description: z.string().max(500, "Como mucho 500 caracteres."),
  base_url: z
    .string()
    .trim()
    .min(8, "Escribe la URL completa.")
    .max(2048)
    .regex(/^https?:\/\//i, "Empieza por http:// o https://."),
});

export type ProjectValues = z.infer<typeof schema>;

function hostOf(url: string): string | undefined {
  try {
    return new URL(url).host.toLowerCase();
  } catch {
    return undefined;
  }
}

export function ProjectForm({
  initial,
  submitLabel,
  onSubmit,
  extra,
}: {
  initial?: ProjectValues;
  submitLabel: string;
  onSubmit: (v: ProjectValues) => Promise<void>;
  extra?: ReactNode;
}) {
  const [error, setError] = useState<unknown>();
  const f = useForm<ProjectValues>({
    resolver: zodResolver(schema),
    defaultValues: initial ?? { name: "", description: "", base_url: "" },
  });
  const url = useWatch({ control: f.control, name: "base_url" });
  const hostChanged = initial && hostOf(url ?? "") && hostOf(url ?? "") !== hostOf(initial.base_url);

  const submit = f.handleSubmit(async (v) => {
    setError(undefined);
    try {
      await onSubmit(v);
    } catch (e) {
      if (e instanceof ApiError && (e.code === "destination_not_allowed" || e.code === "lab_mismatch")) {
        f.setError("base_url", {
          message:
            e.code === "lab_mismatch"
              ? errorMessage(e.code)
              : reasonText(DESTINATION_REASONS, e.detail("reason"), errorMessage(e.code)),
        });
      } else if (!applyFieldErrors(e, f.setError, ["name", "description", "base_url"])) setError(e);
    }
  });

  return (
    <form method="post" onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <TextField label="Nombre" required error={f.formState.errors.name?.message} {...f.register("name")} />
      <TextArea
        label="Descripción"
        hint="Opcional, hasta 500 caracteres."
        error={f.formState.errors.description?.message}
        {...f.register("description")}
      />
      <TextField
        label="URL base de la API"
        required
        inputMode="url"
        spellCheck={false}
        autoCapitalize="none"
        placeholder="https://api.ejemplo.com/v1"
        hint="La dirección pública de tu API, sin usuario, contraseña, ? ni #."
        error={f.formState.errors.base_url?.message}
        className="font-mono"
        {...f.register("base_url")}
      />
      {hostChanged ? (
        <Notice tone="warn" title="Cambiar el servidor obliga a verificar de nuevo">
          La verificación es de <code>{hostOf(initial!.base_url)}</code>. Al guardar con{" "}
          <code>{hostOf(url ?? "")}</code> tendrás que demostrar otra vez que es tuyo antes de ejecutar.
        </Notice>
      ) : null}
      {error ? <ErrorState error={error} compact /> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="primary" busy={f.formState.isSubmitting}>
          {submitLabel}
        </Button>
        {extra}
      </div>
    </form>
  );
}
