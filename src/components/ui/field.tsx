import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "./cn";

// Campos de formulario: etiqueta visible siempre, ayuda y error enlazados con
// aria-describedby, y el error anunciado (role="alert") sin mover el foco.

type FieldShellProps = {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  children: ReactNode;
};

export function FieldShell({ id, label, hint, error, required, children }: FieldShellProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
        {required ? <span className="text-ink-soft font-normal"> (obligatorio)</span> : null}
      </label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="text-ink-soft text-sm">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-danger text-sm font-semibold">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const control = (invalid: boolean) =>
  cn(
    "w-full rounded-[var(--radius-control)] border bg-surface px-3 text-base text-ink",
    "placeholder:text-ink-soft disabled:cursor-not-allowed disabled:bg-surface-2",
    invalid ? "border-danger border-2" : "border-line-strong",
  );

function describedBy(id: string, hint?: ReactNode, error?: string) {
  return [hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined;
}

type Common = { label: ReactNode; hint?: ReactNode; error?: string };

export const TextField = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & Common>(
  function TextField({ label, hint, error, id, className, required, ...rest }, ref) {
    const auto = useId();
    const fid = id ?? auto;
    return (
      <FieldShell id={fid} label={label} hint={hint} error={error} required={required}>
        <input
          ref={ref}
          id={fid}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fid, hint, error)}
          className={cn(control(!!error), "h-10", className)}
          {...rest}
        />
      </FieldShell>
    );
  },
);

export const TextArea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & Common>(
  function TextArea({ label, hint, error, id, className, required, ...rest }, ref) {
    const auto = useId();
    const fid = id ?? auto;
    return (
      <FieldShell id={fid} label={label} hint={hint} error={error} required={required}>
        <textarea
          ref={ref}
          id={fid}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fid, hint, error)}
          className={cn(control(!!error), "min-h-24 py-2", className)}
          {...rest}
        />
      </FieldShell>
    );
  },
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & Common>(
  function Select({ label, hint, error, id, className, required, children, ...rest }, ref) {
    const auto = useId();
    const fid = id ?? auto;
    return (
      <FieldShell id={fid} label={label} hint={hint} error={error} required={required}>
        <select
          ref={ref}
          id={fid}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fid, hint, error)}
          className={cn(control(!!error), "h-10", className)}
          {...rest}
        >
          {children}
        </select>
      </FieldShell>
    );
  },
);

export const Checkbox = forwardRef<
  HTMLInputElement,
  Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label: ReactNode; hint?: ReactNode }
>(function Checkbox({ label, hint, id, className, ...rest }, ref) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={cn("flex items-start gap-2.5", className)}>
      <input
        ref={ref}
        id={fid}
        type="checkbox"
        aria-describedby={hint ? `${fid}-hint` : undefined}
        className="accent-stamp mt-1 size-4 shrink-0"
        {...rest}
      />
      <div>
        <label htmlFor={fid} className="font-semibold">
          {label}
        </label>
        {hint ? (
          <p id={`${fid}-hint`} className="text-ink-soft text-sm">
            {hint}
          </p>
        ) : null}
      </div>
    </div>
  );
});

type Option = { value: string; label: ReactNode; hint?: ReactNode };

export function RadioGroup({
  legend,
  name,
  options,
  value,
  onChange,
  error,
}: {
  legend: ReactNode;
  name: string;
  options: Option[];
  value: string | undefined;
  onChange: (v: string) => void;
  error?: string;
}) {
  const id = useId();
  return (
    <fieldset aria-describedby={error ? `${id}-error` : undefined} className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-semibold">{legend}</legend>
      {options.map((o) => (
        <label key={o.value} className="flex cursor-pointer items-start gap-2.5">
          <input
            type="radio"
            name={name}
            value={o.value}
            checked={value === o.value}
            onChange={() => onChange(o.value)}
            className="accent-stamp mt-1 size-4 shrink-0"
          />
          <span>
            <span className="font-semibold">{o.label}</span>
            {o.hint ? <span className="text-ink-soft block text-sm">{o.hint}</span> : null}
          </span>
        </label>
      ))}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-danger text-sm font-semibold">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
