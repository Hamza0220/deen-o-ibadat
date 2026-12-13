import type { Verse } from "@/lib/quran/verses";
import { sourceLabel } from "@/lib/quran/verses";
import { cn } from "@/lib/cn";
import { AyahBlockActions } from "./AyahBlockActions";

/**
 * Shows one ayah exactly as the source returns it, with its Urdu or English
 * translation (the reader's choice, see TranslationToggle) and
 * a clear citation. Quranic text is marked translate="no" (Quran Foundation
 * guidance) and lang="ar" dir="rtl".
 */
export function AyahBlock({
  verse,
  variant = "paper",
  align = "start",
  showActions = true,
  className,
}: {
  verse: Verse;
  variant?: "paper" | "glass" | "plain";
  align?: "start" | "center";
  showActions?: boolean;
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
        {verse.urdu && (
          <blockquote data-tr-lang="ur" lang="ur" dir="rtl" className="urdu-text text-xl font-medium sm:text-2xl">
            {verse.urdu}
          </blockquote>
        )}
        <blockquote
          data-tr-lang={verse.urdu ? "en" : undefined}
          className="font-display-tight text-xl font-medium leading-snug text-pretty sm:text-2xl"
        >
          &ldquo;{verse.translation}&rdquo;
        </blockquote>
        <figcaption className="mt-4 text-sm text-muted">
          <span className="font-semibold text-accent">Quran {verse.key}</span>
          <span className="mx-2" aria-hidden>·</span>
          <span data-tr-lang={verse.urdu ? "en" : undefined}>{sourceLabel(verse)}</span>
          {verse.urdu && <span data-tr-lang="ur">{sourceLabel(verse, "ur")}</span>}
        </figcaption>
        {showActions && variant !== "plain" && (
          <AyahBlockActions
            ayahKey={verse.key}
            arabic={verse.textUthmani}
            en={verse.translation}
            ur={verse.urdu}
            align={align}
          />
        )}
      </div>
    </figure>
  );
}
