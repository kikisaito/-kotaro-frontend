"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "@/components/ui/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { useSession } from "@/components/session";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { ErrorState } from "@/components/ui/states";
import { api } from "@/lib/api/client";
import { applyFieldErrors } from "@/lib/forms";
import { PasswordMeter } from "./password-meter";

// Los límites salen de RegisterIn del contrato; la API sigue siendo la que decide.
const schema = z
  .object({
    username: z
      .string()
      .regex(/^[a-zA-Z0-9_]{3,32}$/, "Entre 3 y 32 caracteres: letras sin acentos, números y guion bajo."),
    email: z.email("Escribe un email válido.").max(254),
    password: z.string().min(12, "Al menos 12 caracteres.").max(128, "Como mucho 128 caracteres."),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Las contraseñas no coinciden." });

type Values = z.infer<typeof schema>;

export function RegisterForm() {
  const router = useRouter();
  const { signIn } = useSession();
  const [error, setError] = useState<unknown>();
  const {
    register,
    handleSubmit,
    setError: setFieldError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), mode: "onBlur" });
  const password = useWatch({ control, name: "password" });

  const onSubmit = handleSubmit(async (v) => {
    setError(undefined);
    try {
      await api.POST("/auth/register", {
        body: { username: v.username, email: v.email, password: v.password },
      });
      await signIn({ username: v.username, password: v.password });
      router.replace("/terminos?volver=/proyectos");
      router.refresh();
    } catch (err) {
      if (!applyFieldErrors(err, setFieldError, ["username", "email", "password"])) setError(err);
    }
  });

  return (
    <form method="post" onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <TextField
        label="Usuario"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        required
        hint="Entre 3 y 32 caracteres: letras sin acentos, números y guion bajo."
        error={errors.username?.message}
        {...register("username")}
      />
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        required
        error={errors.email?.message}
        {...register("email")}
      />
      <div className="flex flex-col gap-2">
        <TextField
          label="Contraseña"
          type="password"
          autoComplete="new-password"
          required
          hint="Entre 12 y 128 caracteres. Una frase larga es más segura que una palabra rara."
          error={errors.password?.message}
          {...register("password")}
        />
        <PasswordMeter value={password ?? ""} />
      </div>
      <TextField
        label="Repite la contraseña"
        type="password"
        autoComplete="new-password"
        required
        error={errors.confirm?.message}
        {...register("confirm")}
      />
      {error ? <ErrorState error={error} compact /> : null}
      <Button type="submit" variant="primary" busy={isSubmitting}>
        Crear cuenta
      </Button>
      <p className="text-ink-soft text-sm">
        Al crear la cuenta aceptas usar Kotaro solo sobre APIs propias o autorizadas. Lee los{" "}
        <Link href="/terminos">términos de uso responsable</Link>.
      </p>
    </form>
  );
}
