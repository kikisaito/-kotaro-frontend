import {
  entry,
  FINDING_STATUS,
  RUN_STATUS,
  SEVERITY,
  VERDICT,
  VERIFICATION_STATUS,
  type Tone,
} from "@/i18n/labels";
import { cn } from "./cn";

// Insignias de estado: siempre texto + una marca de forma, nunca solo color.

const TONES: Record<Tone, string> = {
  critical: "text-sev-critical border-sev-critical",
  high: "text-sev-high border-sev-high",
  medium: "text-sev-medium border-sev-medium",
  low: "text-sev-low border-sev-low",
  info: "text-sev-info border-sev-info",
  ok: "text-ok border-ok bg-ok-wash",
  warn: "text-warn border-warn bg-warn-wash",
  danger: "text-danger border-danger bg-danger-wash",
  stamp: "text-stamp border-stamp bg-stamp-wash",
  neutral: "text-ink-soft border-line-strong",
};

/** Marca de severidad: más relleno cuanto más grave (se lee sin color). */
const SEVERITY_MARK: Record<string, string> = {
  critical: "■■■■",
  high: "■■■□",
  medium: "■■□□",
  low: "■□□□",
  info: "□□□□",
};

export function Badge({
  tone,
  children,
  className,
}: {
  tone: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[var(--radius-control)] border px-2 py-0.5 text-sm font-semibold whitespace-nowrap",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function SeverityBadge({ value }: { value: string | null | undefined }) {
  const e = entry(SEVERITY, value);
  return (
    <Badge tone={e.tone}>
      <span aria-hidden="true" className="font-mono text-xs tracking-tighter">
        {SEVERITY_MARK[e.raw] ?? "····"}
      </span>
      {e.label}
    </Badge>
  );
}

function Simple({ map, value }: { map: Parameters<typeof entry>[0]; value: string | null | undefined }) {
  const e = entry(map, value);
  return <Badge tone={e.tone}>{e.label}</Badge>;
}

export const FindingStatusBadge = ({ value }: { value: string | null | undefined }) => (
  <Simple map={FINDING_STATUS} value={value} />
);
export const RunStatusBadge = ({ value }: { value: string | null | undefined }) => (
  <Simple map={RUN_STATUS} value={value} />
);
export const VerdictBadge = ({ value }: { value: string | null | undefined }) => (
  <Simple map={VERDICT} value={value} />
);
export const VerificationBadge = ({ value }: { value: string | null | undefined }) => (
  <Simple map={VERIFICATION_STATUS} value={value} />
);
