import { Suspense } from "react";
import Link from "next/link";
import { PageTransition } from "@/components/app/PageTransition";
import { SourcedHadith } from "@/components/hadith/SourcedHadith";
import { ItikafBoard } from "@/components/itikaf/ItikafBoard";
import { AyahBlock } from "@/components/quran/AyahBlock";
import { TranslationToggle } from "@/components/tonight/TranslationToggle";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { getHadith } from "@/lib/hadith";
import { ITIKAF_AYAH, ITIKAF_HADITH } from "@/lib/ramadan-guide";
import { getVerses } from "@/lib/quran/verses";

export const metadata = {
  title: "I'tikaf: virtues, rules and who is sitting near you",
  description: "What the Quran and the Sunnah say about I'tikaf, and a board to find a mosque and see who is sitting.",
};

/**
 * I'tikaf page. The ayah and hadith are fetched from their sources and shown unaltered with their gradings; the
 * interface words are ours. The board lets mosques and adults say where I'tikaf is. Please have it reviewed by a
 * scholar.
 */
export default function ItikafPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow="I'tikaf · اعتکاف"
        title="Stay near your Lord"
        subtitle="The last ten nights in the mosque. Find a place near you, see who is sitting, and read what the Quran and the Sunnah say."
      />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Sections" className="flex flex-wrap gap-2 text-sm font-semibold">
          <a href="#board" className="neu-raised-sm neu-press inline-flex min-h-11 items-center rounded-full px-4">
            Near you
          </a>
          <a href="#virtues" className="neu-raised-sm neu-press inline-flex min-h-11 items-center rounded-full px-4">
            Virtues and rules
          </a>
          <Link href="/nights" className="neu-raised-sm neu-press inline-flex min-h-11 items-center rounded-full px-4">
            Ramadan nights
          </Link>
        </nav>
        <TranslationToggle />
      </div>

      <section id="board" aria-labelledby="board-title" className="scroll-mt-24">
        <h2 id="board-title" className="font-display-tight mb-4 text-3xl font-semibold">
          Near you{" "}
          <span lang="ur" className="urdu-text text-2xl font-normal text-muted">
            آپ کے قریب
          </span>
        </h2>
        <ItikafBoard />
      </section>

      <section id="virtues" aria-labelledby="virtues-title" className="mt-12 scroll-mt-24">
        <h2 id="virtues-title" className="font-display-tight text-3xl font-semibold">
          Its virtue and its rules{" "}
          <span lang="ur" className="urdu-text text-2xl font-normal text-muted">
            فضیلت اور احکام
          </span>
        </h2>
        <Notice title="Ask before you sit" className="mb-6 mt-3">
          The rules of I&apos;tikaf (who may sit, where, and what breaks it) differ between schools. What follows is
          the text of the sources with their gradings; please ask your imam before you begin.
        </Notice>
        <Suspense fallback={<div className="neu-raised h-96 motion-safe:animate-pulse" aria-label="Loading" />}>
          <Virtues />
        </Suspense>
      </section>

      <p className="mt-10 text-xs leading-5 text-muted">
        Quran text and translations: Quran Foundation. Hadith: the open Hadith API by Fawaz Ahmed with the gradings it
        carries, shown unaltered. The board shows only what people choose to share; the App never takes or holds money.
      </p>
    </PageTransition>
  );
}

async function Virtues() {
  const [verses, hadith] = await Promise.all([
    getVerses([ITIKAF_AYAH]).catch(() => []),
    Promise.all(ITIKAF_HADITH.map((r) => getHadith(r.collection, r.number).catch(() => null))),
  ]);
  if (!verses[0] && !hadith.some(Boolean)) {
    return <p className="neu-inset p-6 text-sm text-muted">This section could not be loaded. Please try again.</p>;
  }
  return (
    <div className="grid gap-8">
      {verses[0] && <AyahBlock verse={verses[0]} />}
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        {hadith.map((h) => (h ? <SourcedHadith key={`${h.collection}${h.number}`} hadith={h} /> : null))}
      </div>
    </div>
  );
}
