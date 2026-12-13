import { ArrowSquareOutIcon } from "@phosphor-icons/react/ssr";
import type { DailyHadith } from "@/lib/hadith";
import { cn } from "@/lib/cn";
import { HadithShareButtons } from "./HadithShareButtons";

/**
 * The hadith of the day: Arabic exactly as the source gives it, with the
 * Urdu (default) or English translation, its number in Sahih al-Bukhari and
 * a link to read it on sunnah.com. `compact` clips long text (for Home).
 */
export function HadithCard({ hadith, compact = false }: { hadith: DailyHadith; compact?: boolean }) {
  return (
    <article className="neu-raised grain bg-raised p-6 sm:p-8">
      <div className="relative z-[2]">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
          <span data-tr-lang="ur" lang="ur" className="urdu-text normal-case tracking-normal">
            {hadith.hijri.day} {hadith.hijri.monthUr} {hadith.hijri.year} · {hadith.theme.ur}
          </span>
          <span data-tr-lang="en">
            {hadith.hijri.day} {hadith.hijri.monthEn} {hadith.hijri.year} AH · {hadith.theme.en}
          </span>
        </p>

        <p
          lang="ar"
          dir="rtl"
          translate="no"
          className={cn("classical-text mt-4 text-text", compact && "line-clamp-4")}
        >
          {hadith.arabic}
        </p>

        <div className="gold-rule my-5 w-32" aria-hidden />

        <p data-tr-lang="ur" lang="ur" dir="rtl" className={cn("urdu-text text-lg", compact && "line-clamp-4")}>
          {hadith.urdu}
        </p>
        <p data-tr-lang="en" className={cn("leading-7 text-pretty", compact && "line-clamp-4")}>
          {hadith.english}
        </p>

        <footer className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm">
          <p>
            <span className="font-semibold text-accent">Sahih al-Bukhari {hadith.number}</span>
            <span className="text-muted"> · Book of {hadith.book}</span>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <HadithShareButtons
              collection="Sahih al-Bukhari"
              number={hadith.number}
              book={hadith.book}
              arabic={hadith.arabic}
              urdu={hadith.urdu}
              english={hadith.english}
              url={hadith.url}
            />
            <a
              href={hadith.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 px-2 font-semibold text-accent underline-offset-4 hover:underline"
            >
              Read on sunnah.com <ArrowSquareOutIcon size={14} aria-hidden />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </div>
        </footer>
        {!compact && (
          <p className="mt-2 text-xs leading-5 text-muted">
            Text from the open Hadith API (Fawaz Ahmed, github.com/fawazahmed0/hadith-api), shown unaltered. English
            translation: Muhsin Khan. The source does not name the Urdu translator. The Islamic date follows the Umm
            al-Qura calendar and can differ by a day from the local moon sighting.
          </p>
        )}
      </div>
    </article>
  );
}
