import { ArrowSquareOutIcon } from "@phosphor-icons/react/ssr";
import type { GradedHadith } from "@/lib/hadith";
import { HadithShareButtons } from "./HadithShareButtons";

/**
 * One hadith exactly as the source gives it: Arabic, then the Urdu (default)
 * or English translation, its collection and number, its grading by named
 * scholars when the source has one, and a link to sunnah.com.
 */
export function SourcedHadith({ hadith }: { hadith: GradedHadith }) {
  return (
    <article className="neu-raised grain bg-raised p-6 sm:p-8">
      <div className="relative z-[2]">
        <p lang="ar" dir="rtl" translate="no" className="classical-text text-text">
          {hadith.arabic}
        </p>
        <div className="gold-rule my-5 w-32" aria-hidden />
        <p data-tr-lang="ur" lang="ur" dir="rtl" className="urdu-text text-lg">
          {hadith.urdu}
        </p>
        <p data-tr-lang="en" className="leading-7 text-pretty">
          {hadith.english}
        </p>

        {hadith.grades.length > 0 && (
          <p className="neu-inset mt-5 p-4 text-sm leading-6">
            <span className="font-semibold">Grading: </span>
            {hadith.grades.map((g) => `${g.name}: ${g.grade}`).join(" · ")}
          </p>
        )}

        <footer className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm">
          <p className="font-semibold text-accent">
            {hadith.collection} {hadith.number}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <HadithShareButtons
              collection={hadith.collection}
              number={hadith.number}
              arabic={hadith.arabic}
              urdu={hadith.urdu}
              english={hadith.english}
              url={hadith.url}
              grades={hadith.grades}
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
      </div>
    </article>
  );
}
