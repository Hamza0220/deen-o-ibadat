import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * A neumorphic medallion that holds one icon (thin, engraved style).
 * Decorative by default: pass a label only when the icon carries meaning
 * that is not written next to it.
 */
export function IconBadge({
  children,
  size = "md",
  tone = "accent",
  label,
  className,
}: {
  children: ReactNode;
  size?: "sm" | "md" | "lg";
  tone?: "accent" | "muted" | "night";
  label?: string;
  className?: string;
}) {
  const sizes = { sm: "h-10 w-10", md: "h-12 w-12", lg: "h-14 w-14" } as const;
  const tones = {
    accent: "neu-raised-sm text-accent",
    muted: "neu-raised-sm text-muted",
    night: "glass-night text-[#e2b04a] rounded-[var(--radius-control)]",
  } as const;
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center", sizes[size], tones[tone], className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {children}
    </span>
  );
}
