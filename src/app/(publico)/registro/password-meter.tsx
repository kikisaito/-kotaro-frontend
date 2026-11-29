import { cn } from "@/components/ui/cn";
import { passwordStrength } from "@/lib/forms";

/** Medidor orientativo: cuatro tramos y el texto (nunca solo color). */
export function PasswordMeter({ value }: { value: string }) {
  if (!value) return null;
  const { score, label } = passwordStrength(value);
  return (
    <div className="flex items-center gap-3" aria-live="polite">
      <div className="flex gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 w-8 rounded-full",
              i <= score ? (score <= 1 ? "bg-danger" : score === 2 ? "bg-warn" : "bg-ok") : "bg-surface-2",
            )}
          />
        ))}
      </div>
      <span className="text-ink-soft text-sm">Fortaleza: {label}</span>
    </div>
  );
}
