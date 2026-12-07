import type { ElementType, ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Card surfaces:
 * - raised : neumorphic panel (default for app content)
 * - inset  : neumorphic well (progress tracks, quiet areas)
 * - glass  : frosted panel (overlays, content over imagery)
 * - paper  : raised + parchment grain (skeuomorphic, for Quran/brief cards)
 */
export type CardVariant = "raised" | "inset" | "glass" | "paper";

const variants: Record<CardVariant, string> = {
  raised: "neu-raised",
  inset: "neu-inset",
  glass: "glass rounded-[var(--radius-card)]",
  paper: "neu-raised grain bg-raised",
};

export function Card({
  as: Tag = "section",
  variant = "raised",
  className,
  children,
  ...rest
}: {
  as?: ElementType;
  variant?: CardVariant;
  className?: string;
  children: ReactNode;
  id?: string;
  "aria-labelledby"?: string;
}) {
  return (
    <Tag className={cn(variants[variant], "min-w-0 p-5 sm:p-7", className)} {...rest}>
      {/* Content sits above the grain overlay */}
      <div className="relative z-[2]">{children}</div>
    </Tag>
  );
}
