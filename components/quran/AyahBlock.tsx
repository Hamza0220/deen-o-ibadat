import type { Verse } from "@/lib/quran/verses";
import { sourceLabel } from "@/lib/quran/verses";
import { cn } from "@/lib/cn";

/**
 * Shows one ayah exactly as the source returns it, with its translation and
 * a clear citation. Quranic text is marked translate="no" (Quran Foundation
 * guidance) and lang="ar" dir="rtl".
 */
export function AyahBlock({
  verse,
  variant = "paper",
  align = "start",
  className,
}: {
  verse: Verse;
  variant?: "paper" | "glass" | "plain";
  align?: "start" | "center";
  className?: string;
}) {
  const surface =
    variant === "paper"
      ? "neu-raised grain bg-raised p-6 sm:p-8"
      : variant === "glass"
        ? "glass rounded-[var(--radius-card)] p-6 sm:p-8"
        : "";
  return (
    <figure className={cn(surface, align === "center" && "text-center", className)}>
      <div className="relative z-[2]">
        <p lang="ar" dir="rtl" translate="no" className="quran-text text-text">
          {verse.textUthmani}
        </p>
        <div className={cn("gold-rule my-5", align === "center" ? "mx-auto w-40" : "w-32")} aria-hidden />
        <blockquote className="font-display-tight text-xl font-medium leading-snug text-pretty sm:text-2xl">
          &ldquo;{verse.translation}&rdquo;
        </blockquote>
        <figcaption className="mt-4 text-sm text-muted">
          <span className="font-semibold text-accent">Quran {verse.key}</span>
          <span className="mx-2" aria-hidden>·</span>
          <span>{sourceLabel(verse)}</span>
        </figcaption>
      </div>
    </figure>
  );
}
