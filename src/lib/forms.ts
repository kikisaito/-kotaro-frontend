import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { ApiError } from "./api/problem";

/**
 * Lleva los errores por campo de un 422 (errors: [{field, msg}]) al formulario.
 * Devuelve true si alguno encajó con un campo del formulario.
 */
export function applyFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): boolean {
  if (!(error instanceof ApiError) || error.errors.length === 0) return false;
  let matched = false;
  for (const e of error.errors) {
    const name = e.field.split(".").pop() as Path<T>;
    if (fields.includes(name)) {
      setError(name, { type: "server", message: e.msg || "Valor no válido." });
      matched = true;
    }
  }
  return matched;
}

/** Fortaleza orientativa de una contraseña (0–4). La API solo exige 12–128 caracteres. */
export function passwordStrength(pw: string): { score: 0 | 1 | 2 | 3 | 4; label: string } {
  if (pw.length < 12) return { score: 0, label: "Demasiado corta: al menos 12 caracteres" };
  let score = 1;
  if (pw.length >= 16) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  if (/^(.)\1+$/.test(pw) || /^(?:0123|1234|abcd|qwer|pass)/i.test(pw)) score = 1;
  const s = Math.min(score, 4) as 1 | 2 | 3 | 4;
  return { score: s, label: ["", "Débil", "Aceptable", "Buena", "Muy buena"][s]! };
}
