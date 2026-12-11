import { Suspense } from "react";
import { PageTransition } from "@/components/app/PageTransition";
import { SourcedHadith } from "@/components/hadith/SourcedHadith";
import { FidyaCalculator } from "@/components/qaza/FidyaCalculator";
import { QazaTracker } from "@/components/qaza/QazaTracker";
import { AyahBlock } from "@/components/quran/AyahBlock";
import { TranslationToggle } from "@/components/tonight/TranslationToggle";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { getHadith, type HadithCollection } from "@/lib/hadith";
import { getVerses } from "@/lib/quran/verses";

export const metadata = { title: "Missed fasts (qaza) and fidya" };

/**
 * Missed Ramadan fasts: a private list to make them up, a fidya calculator, and the evidence from the Quran and
 * the hadith. The ayat and hadith are chosen by reference only; their text comes unaltered from Quran Foundation
 * and the Hadith API, with the gradings the source gives. Topic labels are ours. Please have this page reviewed
 * by a scholar.
 */
const EVIDENCE: (
  | { kind: "ayah"; key: string; topic: string }
  | { kind: "hadith"; collection: HadithCollection; n: number; topic: string }
)[] = [
  { kind: "ayah", key: "2:184", topic: "Days made up later, and fidya" },
  { kind: "ayah", key: "2:185", topic: "The sick and the traveller" },
  { kind: "hadith", collection: "tirmidhi", n: 787, topic: "Fasts missed in the monthly period" },
  { kind: "hadith", collection: "abudawud", n: 2408, topic: "The traveller, the pregnant and the nursing woman" },
  { kind: "hadith", collection: "bukhari", n: 1950, topic: "Aishah made up her fasts in Sha'ban" },
  { kind: "hadith", collection: "bukhari", n: 4505, topic: "Ibn Abbas on fidya for the elderly" },
];

const SECTIONS = [
  ["#list", "My missed fasts"],
  ["#fidya", "Fidya"],
  ["#evidence", "From the Quran and Sunnah"],
] as const;

export default function QazaPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow="Missed fasts and fidya · قضا روزے اور فدیہ"
        title="Make up what was missed, at your own pace"
        subtitle="Keep a private list of the Ramadan fasts you missed, tick each one off as you keep it, and work out fidya if fasting is not possible."
      />

      <Notice title="A guide, not a fatwa" className="mb-6">
        The schools of fiqh differ on some cases: for example, whether a pregnant or nursing woman makes up the days
        only or also gives fidya, and what is due when making up is delayed past the next Ramadan. Please ask a scholar
        you trust about your own case, and your doctor before fasting if you are unwell.
      </Notice>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Sections" className="flex flex-wrap gap-2 text-sm font-semibold">
          {SECTIONS.map(([href, label]) => (
            <a key={href} href={href} className="neu-raised-sm neu-press inline-flex min-h-11 items-center rounded-full px-4">
              {label}
            </a>
          ))}
        </nav>
        <TranslationToggle />
      </div>

      <div id="list" className="scroll-mt-24">
        <QazaTracker />
      </div>

      <div id="fidya" className="mt-12 grid scroll-mt-24 gap-6 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] 2xl:items-start">
        <FidyaCalculator />
        <Suspense fallback={<div className="neu-raised h-80 motion-safe:animate-pulse" aria-label="Loading" />}>
          <FidyaAyah />
        </Suspense>
      </div>

      <section id="evidence" aria-labelledby="evidence-title" className="mt-12 scroll-mt-24">
        <h2 id="evidence-title" className="font-display-tight mb-5 text-3xl font-semibold">
          From the Quran and Sunnah
        </h2>
        <Suspense fallback={<div className="neu-raised h-96 motion-safe:animate-pulse" aria-label="Loading" />}>
          <Evidence />
        </Suspense>
      </section>

      <p className="mt-10 text-xs leading-5 text-muted">
        Quran text and translations: Quran Foundation. Hadith: Sahih al-Bukhari, Jami&apos; at-Tirmidhi and Sunan Abi
        Dawud through the open Hadith API by Fawaz Ahmed, shown unaltered with the gradings the source gives. The fidya
        weights are the ones commonly announced for fitrana; the rules and figures on this page are for a scholar to
        confirm.
      </p>
    </PageTransition>
  );
}

function Topic({ children }: { children: string }) {
  return <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-accent">{children}</h3>;
}

/** 2:184 beside the calculator: the ayah fidya comes from */
async function FidyaAyah() {
  const [verse] = await getVerses(["2:184"]).catch(() => []);
  if (!verse) return null;
  return (
    <article>
      <Topic>Where fidya comes from</Topic>
      <AyahBlock verse={verse} />
    </article>
  );
}

async function Evidence() {
  const ayahKeys = EVIDENCE.flatMap((e) => (e.kind === "ayah" ? [e.key] : []));
  // One entry per EVIDENCE item (null for ayat), so the index lines up with EVIDENCE.
  const [verses, hadiths] = await Promise.all([
    getVerses(ayahKeys).catch(() => []),
    Promise.all(EVIDENCE.map((e) => (e.kind === "hadith" ? getHadith(e.collection, e.n).catch(() => null) : null))),
  ]);
  if (verses.length === 0 && hadiths.every((h) => h === null)) {
    return <p className="neu-inset p-6 text-sm text-muted">This section could not be loaded. Please try again.</p>;
  }
  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
      {EVIDENCE.map((item, i) => {
        if (item.kind === "ayah") {
          const verse = verses.find((v) => v.key === item.key);
          return verse ? (
            <article key={item.key}>
              <Topic>{item.topic}</Topic>
              <AyahBlock verse={verse} />
            </article>
          ) : null;
        }
        const hadith = hadiths[i];
        return hadith ? (
          <article key={`${item.collection}${item.n}`}>
            <Topic>{item.topic}</Topic>
            <SourcedHadith hadith={hadith} />
          </article>
        ) : null;
      })}
    </div>
  );
}
