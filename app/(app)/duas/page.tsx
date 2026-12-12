import { Suspense } from "react";
import { ArrowSquareOutIcon } from "@phosphor-icons/react/ssr";
import { PageTransition } from "@/components/app/PageTransition";
import { DailyAdhkar } from "@/components/duas/DailyAdhkar";
import { RamadanDuas } from "@/components/duas/RamadanDuas";
import { AyahBlock } from "@/components/quran/AyahBlock";
import { TranslationToggle } from "@/components/tonight/TranslationToggle";
import { PageHeader } from "@/components/ui/PageHeader";
import { bookHadith } from "@/lib/hadith";
import { getVerses } from "@/lib/quran/verses";

export const metadata = { title: "Duas and adhkar" };

/**
 * Supplications from the Quran (the ayat that begin "Our Lord" / "My Lord")
 * by reference only; their text and translations come from Quran Foundation.
 * Please have this list reviewed by a scholar.
 */
const QURAN_DUAS = [
  "2:127", "2:201", "2:250", "2:286", "3:8", "3:16", "3:53", "3:147", "3:193", "7:23", "7:47", "7:126",
  "10:85", "14:40", "14:41", "17:24", "17:80", "18:10", "20:25", "20:114", "21:87", "23:97", "23:109",
  "23:118", "25:65", "25:74", "26:83", "27:19", "28:24", "40:7", "46:15", "59:10", "60:4", "66:8",
];

/** Book of Invocations (Kitab ad-Da'awat) in Sahih al-Bukhari: section 80 of the Hadith API. */
const BUKHARI_INVOCATIONS = 80;

/** Duas from the Quran and the Sunnah, every one shown from its source with Urdu or English. */
export default function DuasPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow="Duas and adhkar"
        title="Duas from the Quran and Sunnah"
        subtitle="Supplications from the Quran, and the Book of Invocations of Sahih al-Bukhari. Every text is shown from its source."
      />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Sections" className="flex flex-wrap gap-2 text-sm font-semibold">
          <a href="#ramadan-duas" className="neu-raised-sm neu-press inline-flex min-h-11 items-center rounded-full px-4">
            Sehri and iftar
          </a>
          <a href="#daily-adhkar" className="neu-raised-sm neu-press inline-flex min-h-11 items-center rounded-full px-4">
            Daily adhkar
          </a>
          <a href="#quran-duas" className="neu-raised-sm neu-press inline-flex min-h-11 items-center rounded-full px-4">
            From the Quran
          </a>
          <a href="#sunnah-duas" className="neu-raised-sm neu-press inline-flex min-h-11 items-center rounded-full px-4">
            From the Sunnah
          </a>
        </nav>
        <TranslationToggle />
      </div>

      <Suspense fallback={<div className="neu-raised mb-12 h-72 motion-safe:animate-pulse" aria-label="Loading" />}>
        <RamadanDuas />
      </Suspense>

      <section id="daily-adhkar" aria-labelledby="daily-adhkar-title" className="mb-12 scroll-mt-24">
        <h2 id="daily-adhkar-title" className="font-display-tight text-3xl font-semibold">
          Daily adhkar{" "}
          <span lang="ur" dir="rtl" className="urdu-text text-2xl font-normal text-muted">
            روزانہ کے اذکار
          </span>
        </h2>
        <p className="mb-5 mt-1 max-w-3xl text-muted">
          Morning and evening, after the prayer, and the Witr qunoot. Each one is shown from its source with the
          grading of the named scholars. Read the grading beside each one.
        </p>
        <Suspense fallback={<div className="neu-raised h-96 motion-safe:animate-pulse" aria-label="Loading adhkar" />}>
          <DailyAdhkar />
        </Suspense>
      </section>

      <section id="quran-duas" aria-labelledby="quran-duas-title" className="scroll-mt-24">
        <h2 id="quran-duas-title" className="font-display-tight mb-4 text-2xl font-semibold">
          Duas from the Quran
        </h2>
        <Suspense fallback={<div className="neu-raised h-96 motion-safe:animate-pulse" aria-label="Loading duas" />}>
          <QuranDuas />
        </Suspense>
      </section>

      <section id="sunnah-duas" aria-labelledby="sunnah-duas-title" className="mt-12 scroll-mt-24">
        <h2 id="sunnah-duas-title" className="font-display-tight text-2xl font-semibold">
          From the Sunnah: Sahih al-Bukhari, Book of Invocations
        </h2>
        <p className="mb-4 mt-1 text-sm text-muted">Tap a hadith to read it in full.</p>
        <Suspense fallback={<div className="neu-raised h-96 motion-safe:animate-pulse" aria-label="Loading hadith" />}>
          <SunnahDuas />
        </Suspense>
      </section>

      <p className="mt-10 text-xs leading-5 text-muted">
        Quran text and translations: Quran Foundation (Urdu: Fatah Muhammad Jalandhari, English: Saheeh
        International). Hadith: the open Hadith API by Fawaz Ahmed, shown unaltered (English: Muhsin Khan; the source
        does not name the Urdu translator).
      </p>
    </PageTransition>
  );
}

async function QuranDuas() {
  const verses = await getVerses(QURAN_DUAS).catch(() => []);
  if (verses.length === 0) {
    return <p className="neu-inset p-6 text-sm text-muted">The duas could not be loaded. Please try again.</p>;
  }
  return (
    <div className="grid gap-5">
      {verses.map((verse) => (
        <AyahBlock key={verse.key} verse={verse} />
      ))}
    </div>
  );
}

async function SunnahDuas() {
  const hadiths = await bookHadith(BUKHARI_INVOCATIONS).catch(() => []);
  if (hadiths.length === 0) {
    return <p className="neu-inset p-6 text-sm text-muted">The hadith could not be loaded. Please try again.</p>;
  }
  return (
    <ul className="grid gap-3">
      {hadiths.map((h) => (
        <li key={h.number}>
          <details className="neu-raised group p-5">
            <summary className="flex min-h-11 cursor-pointer list-none items-start gap-3">
              <span className="neu-inset shrink-0 rounded-full px-3 py-1 text-xs font-semibold text-accent">
                {h.number}
              </span>
              <span className="min-w-0 flex-1">
                <span data-tr-lang="ur" lang="ur" dir="rtl" className="urdu-text line-clamp-2 group-open:hidden">
                  {h.urdu}
                </span>
                <span data-tr-lang="en" className="line-clamp-2 text-sm leading-6 group-open:hidden">
                  {h.english}
                </span>
                <span className="hidden text-sm font-semibold group-open:inline">Sahih al-Bukhari {h.number}</span>
              </span>
            </summary>
            <div className="mt-4">
              <p lang="ar" dir="rtl" translate="no" className="classical-text text-text">
                {h.arabic}
              </p>
              <div className="gold-rule my-4 w-24" aria-hidden />
              <p data-tr-lang="ur" lang="ur" dir="rtl" className="urdu-text text-lg">
                {h.urdu}
              </p>
              <p data-tr-lang="en" className="leading-7 text-pretty">
                {h.english}
              </p>
              <a
                href={h.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-accent underline-offset-4 hover:underline"
              >
                Read on sunnah.com <ArrowSquareOutIcon size={14} aria-hidden />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
