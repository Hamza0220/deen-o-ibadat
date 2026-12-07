import { useId } from "react";
import { cn } from "@/lib/cn";

/**
 * Brand mark: a mihrab (prayer niche) arch with a hanging lamp inside.
 * Thin engraved strokes in lamp gold, so it reads as premium, not playful.
 */
export function LogoMark({ size = 36, className }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`g-${id}`} x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F6DC97" />
          <stop offset="0.45" stopColor="#E2B04A" />
          <stop offset="1" stopColor="#B97F21" />
        </linearGradient>
        <radialGradient id={`glow-${id}`} cx="24" cy="27" r="7" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F6DC97" stopOpacity="0.9" />
          <stop offset="1" stopColor="#E2B04A" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Outer mihrab arch */}
      <path
        d="M8 44V22.5C8 13.6 14.9 7.2 24 4c9.1 3.2 16 9.6 16 18.5V44"
        stroke={`url(#g-${id})`}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Inner arch */}
      <path
        d="M13 44V24c0-6.1 4.4-10.8 11-13.4C30.6 13.2 35 17.9 35 24v20"
        stroke={`url(#g-${id})`}
        strokeWidth="1.1"
        strokeLinecap="round"
        opacity="0.55"
      />
      {/* Chain */}
      <path d="M24 10.8V18.5" stroke={`url(#g-${id})`} strokeWidth="1.1" strokeLinecap="round" />
      {/* Lamp glow */}
      <circle cx="24" cy="27" r="7" fill={`url(#glow-${id})`} />
      {/* Lamp cap and body */}
      <path d="M21.2 18.5h5.6" stroke={`url(#g-${id})`} strokeWidth="1.6" strokeLinecap="round" />
      <path
        d="M20 20.5h8l-1.6 9.2a2.4 2.4 0 0 1-2.4 2h0a2.4 2.4 0 0 1-2.4-2L20 20.5Z"
        stroke={`url(#g-${id})`}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Base line */}
      <path d="M6 44h36" stroke={`url(#g-${id})`} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/** Mark + wordmark. `tone="night"` is for the dark hero and glass nav on it. */
export function Logo({ tone = "auto", className }: { tone?: "auto" | "night"; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span
        className={cn(
          "font-display-tight text-[1.35rem] font-semibold leading-none",
          tone === "night" ? "text-[#ede9e1]" : "text-text",
        )}
      >
        Deen <span className={tone === "night" ? "text-[#e2b04a]" : "text-accent"}>o</span> Ibadat
      </span>
    </span>
  );
}
