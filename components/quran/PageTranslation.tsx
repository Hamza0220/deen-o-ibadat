import { TranslationToggle } from "@/components/tonight/TranslationToggle";
import { Fragment } from "react";
import type { PageTranslation as PageTranslationData } from "@/lib/quran/mushaf";
import type { Ruku } from "@/lib/quran/structure";
import { TRANSLATIONS } from "@/lib/quran/verses";

/**
 * Translation of the ayat on one mushaf page, under the page. Urdu by
 * default, English as an option (the same choice everywhere in the app).
 * Text from Quran Foundation, shown unaltered. After the ayah that closes a
 * ruku, a divider says which ruku ended.
 */
export function PageTranslation({
  ayat,
  surahNames,
  rukuEnds = {},
}: {
  ayat: PageTranslationData[];
  surahNames: Record<number, string>;
  /** Rukus by the key of their last ayah ("2:7") */
  rukuEnds?: Record<string, Ruku>;
}) {
  if (ayat.length === 0) return null;
  return (
    <details open className="neu-raised group mt-4 p-4 sm:p-5">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-semibold">
        <span>
          <span data-tr-lang="ur" lang="ur" className="urdu-text">
            اس صفحے کا ترجمہ
          </span>
          <span data-tr-lang="en">Translation of this page</span>
        </span>
        <span aria-hidden className="text-sm text-muted transition-transform group-open:rotate-180">
          ▾
        </span>
      </summary>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">
          <span data-tr-lang="ur">Translation: {TRANSLATIONS.ur.name}</span>
          <span data-tr-lang="en">Translation: {TRANSLATIONS.en.name}</span>
          {" · Quran Foundation"}
        </p>
        <TranslationToggle />
      </div>

      <ol className="mt-4 grid gap-3">
        {ayat.map((a) => {
          const [surah, ayah] = a.key.split(":");
          const ruku = rukuEnds[a.key];
          return (
            <Fragment key={a.key}>
              <li className="neu-inset px-4 py-3">
                <p className="text-xs font-semibold text-accent">
                  {surahNames[Number(surah)] ?? `Surah ${surah}`} · {ayah}
                </p>
                {a.ur && (
                  <p data-tr-lang="ur" lang="ur" dir="rtl" className="urdu-text mt-1 text-lg">
                    {a.ur}
                  </p>
                )}
                <p data-tr-lang={a.ur ? "en" : undefined} className="mt-1 leading-7 text-pretty">
                  {a.en}
                </p>
              </li>
              {ruku && (
                <li className="flex items-center gap-3 text-xs font-semibold text-accent">
                  <span aria-hidden className="h-px flex-1 bg-[color-mix(in_srgb,var(--accent)_40%,transparent)]" />
                  <span data-tr-lang="ur" lang="ur" dir="rtl" className="urdu-text text-sm">
                    {`رکوع ${ruku.surahRuku} مکمل (${ruku.versesCount} آیات) · پارہ ${ruku.juz} کا رکوع ${ruku.juzRuku}`}
                  </span>
                  <span data-tr-lang="en">
                    {`End of ruku ${ruku.surahRuku} of ${ruku.surahRukus} (${ruku.versesCount} ayat) · ruku ${ruku.juzRuku} of juz ${ruku.juz}`}
                  </span>
                  <span aria-hidden className="h-px flex-1 bg-[color-mix(in_srgb,var(--accent)_40%,transparent)]" />
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
    </details>
  );
}
