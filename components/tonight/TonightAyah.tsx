import type { TonightVerse } from "@/lib/quran/tonight";
import { TRANSLATIONS } from "@/lib/quran/verses";
import { cn } from "@/lib/cn";
import { AyahPlayButton } from "./AyahPlayButton";
import { TonightAyahActions } from "./TonightAyahActions";

export { SourceText } from "@/components/quran/SourceText";

/**
 * One ayah exactly as the source gives it, with the English and Urdu
 * translations (only the chosen one is visible) and its reference.
 */
export function TonightAyah({
  verse,
  audioUrl,
  surahName,
  compact = false,
}: {
  verse: TonightVerse;
  audioUrl?: string;
  surahName: string;
  compact?: boolean;
}) {
  return (
    <article className={cn(compact ? "py-5" : "neu-raised grain bg-raised p-6 sm:p-7")}>
      <div className="relative z-[2]">
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="text-sm">
            <span className="font-semibold text-accent">{verse.key}</span>
            {!compact && <span className="text-muted"> · {surahName}</span>}
            {verse.sajdah && (
              <span className="neu-inset ml-2 px-2.5 py-1 text-xs font-semibold text-accent">Sajdah</span>
            )}
          </p>
          {audioUrl && <AyahPlayButton url={audioUrl} label={`ayah ${verse.key}`} />}
        </div>
        <p lang="ar" dir="rtl" translate="no" className={cn("quran-text text-text", compact && "text-[0.9em]")}>
          {verse.arabic}
        </p>
        <p data-tr-lang="en" lang="en" className="mt-4 leading-7 text-pretty">
          {verse.en}
        </p>
        <p data-tr-lang="ur" lang="ur" dir="rtl" className="urdu-text mt-4 text-lg">
          {verse.ur}
        </p>
        {!compact && (
          <>
            <p className="mt-4 text-xs text-muted">
              <span data-tr-lang="en">Translation: {TRANSLATIONS.en.name}</span>
              <span data-tr-lang="ur">Translation: {TRANSLATIONS.ur.name}</span>
              {" · "}Quran Foundation
            </p>
            <TonightAyahActions
              ayahKey={verse.key}
              surahName={surahName}
              arabic={verse.arabic}
              en={verse.en}
              ur={verse.ur}
            />
          </>
        )}
      </div>
    </article>
  );
}
