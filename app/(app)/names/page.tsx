import { Suspense } from "react";
import { PageTransition } from "@/components/app/PageTransition";
import { SourcedHadith } from "@/components/hadith/SourcedHadith";
import { TranslationToggle } from "@/components/tonight/TranslationToggle";
import { PageHeader } from "@/components/ui/PageHeader";
import { NamesTheatre } from "@/components/names/NamesTheatre";
import { NamesVideo } from "@/components/names/NamesVideo";
import { QuranNames } from "@/components/names/QuranNames";
import { getHadith } from "@/lib/hadith";
import { TRANSLATION_NAMES } from "@/lib/kids/content";
import { getNames } from "@/lib/names";
import { getHashrNames } from "@/lib/names-quran";
import { RECITER } from "@/lib/quran/tonight";

export const metadata = { title: "The names of Allah" };

/**
 * The 99 names of Allah. The authentic hadith (Sahih al-Bukhari) says there
 * are 99 names; the commonly recited list comes from Jami' at-Tirmidhi 3507,
 * whose chain scholars have graded weak. Both are shown from their source,
 * with the grading, so the reader knows exactly what each one is.
 */
export default function NamesPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow="Asma ul Husna"
        title="The names of Allah"
        subtitle="Hear the names recited in Surah Al-Hashr, watch the 99 one by one, then read what the hadith says about them, each from its source."
      />
      <div className="mb-5 flex justify-end">
        <TranslationToggle />
      </div>
      <Suspense fallback={<div className="neu-raised h-96 motion-safe:animate-pulse" aria-label="Loading" />}>
        <Names />
      </Suspense>
    </PageTransition>
  );
}

async function Names() {
  const namesLoaded = getNames().catch(() => []);
  const [bukhari, tirmidhi, names, hashr] = await Promise.all([
    getHadith("bukhari", 7392).catch(() => null),
    getHadith("tirmidhi", 3507).catch(() => null),
    namesLoaded,
    // Al-Hashr 59:22-24 recited, with each name marked (only when the list of 99 could be read)
    namesLoaded.then((list) => (list.length === 99 ? getHashrNames(list) : [])).catch(() => []),
  ]);
  if (!bukhari && !tirmidhi) {
    return <p className="neu-inset p-6 text-sm text-muted">These hadith could not be loaded. Please try again.</p>;
  }
  return (
    <div className="grid gap-8">
      {hashr.length > 0 && (
        <QuranNames ayat={hashr} names={names} reciter={RECITER.name} translations={TRANSLATION_NAMES} />
      )}
      <NamesVideo />
      {names.length === 99 && <NamesTheatre names={names} />}
      {bukhari && (
        <section aria-labelledby="names-bukhari">
          <h2 id="names-bukhari" className="font-display-tight mb-3 text-2xl font-semibold">
            Allah has 99 names
          </h2>
          <SourcedHadith hadith={bukhari} />
        </section>
      )}
      {tirmidhi && (
        <section aria-labelledby="names-list">
          <h2 id="names-list" className="font-display-tight text-2xl font-semibold">
            The list of names, as narrated
          </h2>
          <p className="mb-3 mt-1 text-sm leading-6 text-muted">
            The names are listed in this narration of Jami&apos; at-Tirmidhi. Its chain has been graded weak by the
            scholars named below, while many of the names are also found in the Quran. Ask a teacher for guidance.
          </p>
          <SourcedHadith hadith={tirmidhi} />
        </section>
      )}
    </div>
  );
}
