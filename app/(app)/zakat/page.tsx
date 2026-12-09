import { Suspense } from "react";
import { PageTransition } from "@/components/app/PageTransition";
import { SourcedHadith } from "@/components/hadith/SourcedHadith";
import { AyahBlock } from "@/components/quran/AyahBlock";
import { TranslationToggle } from "@/components/tonight/TranslationToggle";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { FitranaCalculator, ZakatCalculator } from "@/components/zakat/Calculators";
import { FitranaObligation, ZakatBenefits, ZakatWithheld } from "@/components/zakat/ZakatEvidence";
import { getHadith } from "@/lib/hadith";
import { getVerses } from "@/lib/quran/verses";

export const metadata = { title: "Zakat, fitrana and sadqa" };

/**
 * Zakat and fitrana calculators with their evidence from the Quran and Sahih al-Bukhari.
 * The ayat and hadith are chosen by reference only; their text comes unaltered from
 * Quran Foundation and the Hadith API. Topic labels are ours. Please have this page
 * reviewed by a scholar.
 */
const SADQA = { ayah: "2:261", hadith: 1410 };

const EVIDENCE: ({ kind: "ayah"; key: string; topic: string } | { kind: "hadith"; n: number; topic: string })[] = [
  { kind: "ayah", key: "2:43", topic: "Zakat alongside prayer" },
  { kind: "ayah", key: "9:60", topic: "Who may receive zakat" },
  { kind: "hadith", n: 1395, topic: "Taken from the wealthy, given to the poor" },
  { kind: "hadith", n: 1447, topic: "The nisab" },
  { kind: "hadith", n: 1503, topic: "Zakat al-Fitr (fitrana)" },
];

const SECTIONS = [
  ["#calculators", "Calculators"],
  ["#benefits", "Why give zakat"],
  ["#withheld", "If withheld"],
  ["#fitrana-ruling", "Fitrana ruling"],
  ["#sadqa", "Sadqa"],
  ["#evidence", "From the Quran and Sunnah"],
] as const;

export default function ZakatPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow="Zakat, fitrana and sadqa · زکوٰۃ، فطرانہ اور صدقہ"
        title="Give what is due, with ease"
        subtitle="Work out your zakat and fitrana on your own phone, and read what the Quran and Sunnah say about giving."
      />

      <Notice title="A guide, not a fatwa" className="mb-6">
        These calculators do simple arithmetic on what you type. For your own case (business, property, loans or
        jewellery), please ask a scholar you trust. The App never takes, holds or sends money: give it yourself to
        those who deserve it.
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

      <div id="calculators" className="grid scroll-mt-24 gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] xl:items-start">
        <ZakatCalculator />
        <FitranaCalculator />
      </div>

      <div className="mt-12 grid gap-12">
        <Suspense fallback={<div className="neu-raised h-80 motion-safe:animate-pulse" aria-label="Loading" />}>
          <ZakatBenefits />
        </Suspense>
        <Suspense fallback={<div className="neu-raised h-80 motion-safe:animate-pulse" aria-label="Loading" />}>
          <ZakatWithheld />
        </Suspense>
        <Suspense fallback={<div className="neu-raised h-60 motion-safe:animate-pulse" aria-label="Loading" />}>
          <FitranaObligation />
        </Suspense>
      </div>

      <section id="sadqa" aria-labelledby="sadqa-title" className="mt-12 scroll-mt-24">
        <h2 id="sadqa-title" className="font-display-tight text-3xl font-semibold">
          Sadqa{" "}
          <span lang="ur" dir="rtl" className="urdu-text text-2xl font-normal text-muted">
            صدقہ
          </span>
        </h2>
        <p className="mb-5 mt-1 text-muted">Voluntary charity, in the words of the Quran and the Prophet ﷺ.</p>
        <Suspense fallback={<div className="neu-raised h-80 motion-safe:animate-pulse" aria-label="Loading" />}>
          <Sadqa />
        </Suspense>
      </section>

      <section id="evidence" aria-labelledby="evidence-title" className="mt-12 scroll-mt-24">
        <h2 id="evidence-title" className="font-display-tight mb-5 text-3xl font-semibold">
          From the Quran and Sunnah
        </h2>
        <Suspense fallback={<div className="neu-raised h-96 motion-safe:animate-pulse" aria-label="Loading" />}>
          <Evidence />
        </Suspense>
      </section>

      <p className="mt-10 text-xs leading-5 text-muted">
        Quran text and translations: Quran Foundation. Hadith: Sahih al-Bukhari through the open Hadith API by Fawaz
        Ahmed, shown unaltered. Nisab: 52.5 tola of silver (five awaq, Sahih al-Bukhari 1447) or 7.5 tola of gold, by the choice made in the calculator. Figures and the rule for mixed holdings are for a scholar to confirm.
      </p>
    </PageTransition>
  );
}

function Topic({ children }: { children: string }) {
  return <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-accent">{children}</h3>;
}

async function Sadqa() {
  const [verses, hadith] = await Promise.all([
    getVerses([SADQA.ayah]).catch(() => []),
    getHadith("bukhari", SADQA.hadith).catch(() => null),
  ]);
  if (!verses[0] && !hadith) {
    return <p className="neu-inset p-6 text-sm text-muted">This section could not be loaded. Please try again.</p>;
  }
  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
      {verses[0] && <AyahBlock verse={verses[0]} />}
      {hadith && <SourcedHadith hadith={hadith} />}
    </div>
  );
}

async function Evidence() {
  const ayahKeys = EVIDENCE.flatMap((e) => (e.kind === "ayah" ? [e.key] : []));
  // One entry per EVIDENCE item (null for ayat), so the index lines up with EVIDENCE.
  const [verses, hadiths] = await Promise.all([
    getVerses(ayahKeys).catch(() => []),
    Promise.all(EVIDENCE.map((e) => (e.kind === "hadith" ? getHadith("bukhari", e.n).catch(() => null) : null))),
  ]);
  return (
    <div className="grid gap-8">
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
          <article key={item.n}>
            <Topic>{item.topic}</Topic>
            <SourcedHadith hadith={hadith} />
          </article>
        ) : null;
      })}
    </div>
  );
}
