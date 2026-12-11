import { Suspense } from "react";
import Link from "next/link";
import { CalculatorIcon } from "@phosphor-icons/react/ssr";
import { PageTransition } from "@/components/app/PageTransition";
import { EidCountdown } from "@/components/eid/EidCountdown";
import { SourcedHadith } from "@/components/hadith/SourcedHadith";
import { AyahBlock } from "@/components/quran/AyahBlock";
import { TranslationToggle } from "@/components/tonight/TranslationToggle";
import { PageHeader } from "@/components/ui/PageHeader";
import { getHadith, type HadithCollection } from "@/lib/hadith";
import { getVerses } from "@/lib/quran/verses";

export const metadata = {
  title: "Eid ul Fitr",
  description: "When Eid ul Fitr is, fitrana before the prayer, and the Sunnah of the day of Eid from the hadith.",
};

/**
 * Eid ul Fitr: the date, a fitrana reminder, and the Sunnah of the day in the order of the morning. The ayah and
 * hadith are chosen by reference only; their text comes unaltered from Quran Foundation and the Hadith API, with
 * the gradings the source gives. The short labels are ours. Please have the selection reviewed by a scholar.
 */
type Item =
  | { kind: "ayah"; key: string; label: string }
  | { kind: "hadith"; collection: HadithCollection; n: number; label: string };

const SUNNAH: Item[] = [
  { kind: "hadith", collection: "bukhari", n: 1509, label: "Give fitrana before the prayer" },
  { kind: "hadith", collection: "abudawud", n: 1609, label: "Why fitrana is given" },
  { kind: "hadith", collection: "bukhari", n: 953, label: "Eat some dates before going out" },
  { kind: "ayah", key: "2:185", label: "Glorify Allah for guiding you" },
  { kind: "hadith", collection: "bukhari", n: 974, label: "The whole family goes out" },
  { kind: "hadith", collection: "bukhari", n: 956, label: "The prayer first, then the khutbah" },
  { kind: "hadith", collection: "bukhari", n: 986, label: "Come back by another way" },
  { kind: "hadith", collection: "abudawud", n: 2433, label: "Then six fasts in Shawwal" },
];

const idOf = (item: Item) => (item.kind === "ayah" ? `e-ayah-${item.key.replace(":", "-")}` : `e-${item.collection}-${item.n}`);

export default function EidPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow="Eid ul Fitr · عید الفطر"
        title="The day of Eid"
        subtitle="When Eid is, fitrana before the prayer, and the Sunnah of the day from the hadith."
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] xl:items-stretch">
        <EidCountdown />
        <section aria-labelledby="fitrana-title" className="neu-raised flex flex-col p-6 sm:p-8">
          <span className="neu-raised-sm inline-flex size-12 items-center justify-center text-accent" aria-hidden>
            <CalculatorIcon size={24} weight="light" />
          </span>
          <h2 id="fitrana-title" className="font-display-tight mt-4 text-2xl font-semibold">
            Give fitrana before the Eid prayer
          </h2>
          <p lang="ur" dir="rtl" className="urdu-text text-muted">
            صدقۂ فطر عید کی نماز سے پہلے
          </p>
          <p className="mt-3 text-sm leading-6 text-muted">
            Work out how much your family gives, then give it to someone in need before you go out to the prayer.
            Deen o Ibadat does not collect or pass on any money.
          </p>
          <Link
            href="/zakat#calculators"
            className="metal-gold mt-5 inline-flex min-h-12 w-fit items-center rounded-[var(--radius-control)] px-5 font-semibold xl:mt-auto"
          >
            Fitrana calculator
          </Link>
        </section>
      </div>

      <section aria-labelledby="morning-title" className="mt-12">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <h2 id="morning-title" className="font-display-tight text-3xl font-semibold">
            The morning of Eid{" "}
            <span lang="ur" className="urdu-text text-2xl font-normal text-muted">
              عید کی صبح
            </span>
          </h2>
          <TranslationToggle />
        </div>
        <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {SUNNAH.map((item, i) => (
            <li key={idOf(item)}>
              <a
                href={`#${idOf(item)}`}
                className="neu-raised-sm neu-press flex h-full min-h-16 items-center gap-3 p-4 text-sm font-semibold"
              >
                <span className="metal-gold grid size-8 shrink-0 place-items-center rounded-full text-xs">{i + 1}</span>
                {item.label}
              </a>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="evidence-title" className="mt-12">
        <h2 id="evidence-title" className="font-display-tight mb-5 text-3xl font-semibold">
          From the Quran and Sunnah
        </h2>
        <Suspense fallback={<div className="neu-raised h-96 motion-safe:animate-pulse" aria-label="Loading" />}>
          <Evidence />
        </Suspense>
      </section>

      <p className="mt-10 text-xs leading-5 text-muted">
        Eid dates are calculated on your device and may differ by a day from the moon sighting where you live. Quran
        text and translations: Quran Foundation. Hadith: Sahih al-Bukhari and Sunan Abi Dawud through the open Hadith
        API by Fawaz Ahmed, shown unaltered with the gradings the source gives. The selection on this page is for a
        scholar to review.
      </p>
    </PageTransition>
  );
}

async function Evidence() {
  const keys = SUNNAH.flatMap((e) => (e.kind === "ayah" ? [e.key] : []));
  // One entry per SUNNAH item (null for the ayah), so the index lines up with SUNNAH.
  const [verses, hadiths] = await Promise.all([
    getVerses(keys).catch(() => []),
    Promise.all(SUNNAH.map((e) => (e.kind === "hadith" ? getHadith(e.collection, e.n).catch(() => null) : null))),
  ]);
  if (verses.length === 0 && hadiths.every((h) => h === null)) {
    return <p className="neu-inset p-6 text-sm text-muted">This section could not be loaded. Please try again.</p>;
  }
  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
      {SUNNAH.map((item, i) => {
        const label = (
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            {i + 1}. {item.label}
          </h3>
        );
        if (item.kind === "ayah") {
          const verse = verses.find((v) => v.key === item.key);
          return verse ? (
            <article key={idOf(item)} id={idOf(item)} className="scroll-mt-24">
              {label}
              <AyahBlock verse={verse} />
            </article>
          ) : null;
        }
        const hadith = hadiths[i];
        return hadith ? (
          <article key={idOf(item)} id={idOf(item)} className="scroll-mt-24">
            {label}
            <SourcedHadith hadith={hadith} />
          </article>
        ) : null;
      })}
    </div>
  );
}
