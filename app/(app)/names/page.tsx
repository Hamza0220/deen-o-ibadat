import { Suspense } from "react";
import { PageTransition } from "@/components/app/PageTransition";
import { SourcedHadith } from "@/components/hadith/SourcedHadith";
import { TranslationToggle } from "@/components/tonight/TranslationToggle";
import { PageHeader } from "@/components/ui/PageHeader";
import { NamesTheatre } from "@/components/names/NamesTheatre";
import { getHadith } from "@/lib/hadith";
import { getNames } from "@/lib/names";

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
        subtitle="Watch the 99 names one by one, then read what the hadith says about them, each from its source."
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
  const [bukhari, tirmidhi, names] = await Promise.all([
    getHadith("bukhari", 7392).catch(() => null),
    getHadith("tirmidhi", 3507).catch(() => null),
    getNames().catch(() => []),
  ]);
  if (!bukhari && !tirmidhi) {
    return <p className="neu-inset p-6 text-sm text-muted">These hadith could not be loaded. Please try again.</p>;
  }
  return (
    <div className="grid gap-8">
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
