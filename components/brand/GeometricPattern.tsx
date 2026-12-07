import { useId } from "react";
import { cn } from "@/lib/cn";

/**
 * Decorative Islamic geometric pattern (interlaced eight-point stars).
 * Very low contrast by design: texture, not content. Hidden from screen readers.
 */
export function GeometricPattern({ className, opacity = 0.08 }: { className?: string; opacity?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      className={cn("pointer-events-none absolute inset-0 h-full w-full", className)}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern id={`star-${id}`} width="64" height="64" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth="0.8">
            {/* Eight-point star: two overlapping squares */}
            <rect x="20" y="20" width="24" height="24" />
            <rect x="20" y="20" width="24" height="24" transform="rotate(45 32 32)" />
            {/* Connecting lattice to neighbouring stars */}
            <path d="M0 32h15M49 32h15M32 0v15M32 49v15" />
            <circle cx="32" cy="32" r="5" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#star-${id})`} opacity={opacity} />
    </svg>
  );
}
