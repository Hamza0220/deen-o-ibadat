import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Buttons follow the style rules in design-system/deen-o-ibadat/MASTER.md:
 * - gold        : skeuomorphic lamp-metal. ONE primary action per view.
 * - neu         : neumorphic, presses in on click. Secondary actions.
 * - glass       : for use on top of imagery or inside glass navigation.
 * - glass-night : glass on the dark night hero.
 * - quiet       : text-style action.
 */
export type ButtonVariant = "gold" | "neu" | "glass" | "glass-night" | "quiet";
export type ButtonSize = "md" | "lg";

const base =
  "inline-flex min-h-11 select-none items-center justify-center gap-2 rounded-[var(--radius-control)] font-semibold tracking-[0.01em] cursor-pointer disabled:cursor-not-allowed disabled:opacity-55";

const variants: Record<ButtonVariant, string> = {
  gold: "metal-gold",
  neu: "neu-raised-sm neu-press text-text",
  glass: "glass text-text transition-colors duration-200 hover:bg-raised",
  "glass-night":
    "glass-night text-[#ede9e1] transition-colors duration-200 hover:bg-white/15",
  quiet:
    "text-muted transition-colors duration-200 hover:text-text hover:bg-[color-mix(in_srgb,var(--accent)_8%,transparent)]",
};

const sizes: Record<ButtonSize, string> = {
  md: "px-5 py-2.5 text-sm",
  lg: "px-7 py-3.5 text-base",
};

type CommonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
};

type LinkButtonProps = CommonProps & { href: string; ariaLabel?: string };
type NativeButtonProps = CommonProps & ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };

export function Button(props: LinkButtonProps | NativeButtonProps) {
  const { variant = "neu", size = "md", className, children } = props;
  const classes = cn(base, variants[variant], sizes[size], className);

  if (typeof props.href === "string") {
    return (
      <Link href={props.href} aria-label={(props as LinkButtonProps).ariaLabel} className={classes}>
        {children}
      </Link>
    );
  }

  // Remove our own props before spreading the rest onto <button>.
  const { variant: _v, size: _s, className: _c, children: _ch, href: _h, type, ...rest } = props as NativeButtonProps;
  void _v; void _s; void _c; void _ch; void _h;
  return (
    <button type={type ?? "button"} className={classes} {...rest}>
      {children}
    </button>
  );
}
