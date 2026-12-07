import type { ReactNode } from "react";
import { CheckCircleIcon, InfoIcon, WarningIcon } from "@phosphor-icons/react/ssr";
import { cn } from "@/lib/cn";

/**
 * Calm information box. Used for "not a fatwa" and "put your phone away"
 * notices. Meaning is always written in text, never shown by colour alone.
 */
export function Notice({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: "info" | "gentle" | "success" | "danger";
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const styles = {
    info: "border-[color-mix(in_srgb,var(--accent)_35%,transparent)] bg-[color-mix(in_srgb,var(--accent)_7%,var(--surface))]",
    gentle: "border-line bg-raised",
    success: "border-[color-mix(in_srgb,var(--success)_40%,transparent)] bg-[color-mix(in_srgb,var(--success)_7%,var(--surface))]",
    danger: "border-[color-mix(in_srgb,var(--danger)_40%,transparent)] bg-[color-mix(in_srgb,var(--danger)_7%,var(--surface))]",
  } as const;
  const icons = {
    info: <InfoIcon size={20} weight="light" className="text-accent" aria-hidden />,
    gentle: <InfoIcon size={20} weight="light" className="text-muted" aria-hidden />,
    success: <CheckCircleIcon size={20} weight="light" className="text-success" aria-hidden />,
    danger: <WarningIcon size={20} weight="light" className="text-danger" aria-hidden />,
  } as const;
  return (
    <div
      role={tone === "danger" ? "alert" : "note"}
      className={cn("flex gap-3 rounded-[var(--radius-control)] border px-4 py-3.5 text-sm leading-6", styles[tone], className)}
    >
      <span className="mt-0.5 shrink-0">{icons[tone]}</span>
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        <div className="text-text/90">{children}</div>
      </div>
    </div>
  );
}
