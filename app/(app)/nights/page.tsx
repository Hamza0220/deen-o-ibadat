import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { PageTransition } from "@/components/app/PageTransition";
import { SourcedHadith } from "@/components/hadith/SourcedHadith";
import { NightsMap } from "@/components/nights/NightsMap";
import { AyahBlock } from "@/components/quran/AyahBlock";
import { TranslationToggle } from "@/components/tonight/TranslationToggle";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { getHadith } from "@/lib/hadith";
import { ASHRAS, QADR_DUA, QADR_HADITH, SHABAN_HADITH } from "@/lib/ramadan-guide";
import { getVerses } from "@/lib/quran/verses";

export const metadata = {
  title: "Ramadan nights: the three tens, Laylat al-Qadr and Shab-e-Barat",
  description:
    "The 30 nights of Ramadan by colour, the odd nights where Laylat al-Qadr is sought, its dua, and the middle night of Sha'ban, each from its source.",
};

/**
 * Ramadan nights guide. Interface words are ours; every ayah and hadith is fetched from its source (Quran
 * Foundation, the Hadith API) and shown unaltered with its grading. Please have this page reviewed by a scholar.
 */
export default function NightsPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow="Ramadan nights · رمضان کی راتیں"
        title="The nights worth waiting for"
        subtitle="The three tens of Ramadan, the odd nights where Laylat al-Qadr is sought, the dua of that night, and the middle night of Sha'ban."
      />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Sections" className="flex flex-wrap gap-2 text-sm font-semibold">
          {[
            ["#calendar", "30 nights"],
            ["#tens", "Duas of the three tens"],
            ["#qadr", "Laylat al-Qadr"],
            ["#shaban", "Shab-e-Barat"],
          ].map(([href, label]) => (
            <a key={href} href={href} className="neu-raised-sm neu-press inline-flex min-h-11 items-center rounded-full px-4">
              {label}
            </a>
          ))}
          <Link href="/itikaf" className="neu-raised-sm neu-press inline-flex min-h-11 items-center rounded-full px-4">
            I&apos;tikaf
          </Link>
        </nav>
        <TranslationToggle />
      </div>

      <section id="calendar" aria-labelledby="calendar-title" className="scroll-mt-24">
        <h2 id="calendar-title" className="font-display-tight mb-4 text-3xl font-semibold">
          The 30 nights
        </h2>
        <Suspense fallback={<div className="neu-raised h-80 motion-safe:animate-pulse" aria-label="Loading" />}>
          <NightsMap />
        </Suspense>
      </section>

      <section id="tens" aria-labelledby="tens-title" className="mt-12 scroll-mt-24">
        <h2 id="tens-title" className="font-display-tight text-3xl font-semibold">
          Duas for each ten{" "}
          <span lang="ur" className="urdu-text text-2xl font-normal text-muted">
            ہر عشرے کی دعائیں
          </span>
        </h2>
        <Notice title="About the three tens" className="mb-6 mt-3">
          Many people divide Ramadan into mercy, forgiveness and freedom from the Fire. That saying comes from a
          narration that scholars have graded weak, so we show it only as a gentle reminder and not as a ruling (see{" "}
          <a className="underline" href="https://islamqa.info/en/answers/21364" target="_blank" rel="noreferrer">
            Islam Q&amp;A
          </a>{" "}
          and{" "}
          <a
            className="underline"
            href="https://seekersguidance.org/uncategorized/research-on-the-famous-hadith-of-the-virtues-of-ramadan-and-its-three-parts/"
            target="_blank"
            rel="noreferrer"
          >
            SeekersGuidance
          </a>
          ). The duas below are ayat of the Quran, shown exactly as they are, that ask for what each ten is known for.
        </Notice>
        <Suspense fallback={<div className="neu-raised h-96 motion-safe:animate-pulse" aria-label="Loading" />}>
          <TensDuas />
        </Suspense>
      </section>

      <section id="qadr" aria-labelledby="qadr-title" className="mt-12 scroll-mt-24">
        <h2 id="qadr-title" className="font-display-tight text-3xl font-semibold">
          Laylat al-Qadr{" "}
          <span lang="ur" className="urdu-text text-2xl font-normal text-muted">
            شبِ قدر
          </span>
        </h2>
        <p className="mb-5 mt-1 max-w-3xl text-muted">
          It is sought in the odd nights of the last ten of Ramadan: the nights of the 21st, 23rd, 25th, 27th and 29th.
          Its date is not fixed in the hadith, so keep every one of these nights.
        </p>
        <Suspense fallback={<div className="neu-raised h-96 motion-safe:animate-pulse" aria-label="Loading" />}>
          <Qadr />
        </Suspense>
      </section>

      <section id="shaban" aria-labelledby="shaban-title" className="mt-12 scroll-mt-24">
        <h2 id="shaban-title" className="font-display-tight text-3xl font-semibold">
          The middle night of Sha&apos;ban{" "}
          <span lang="ur" className="urdu-text text-2xl font-normal text-muted">
            شبِ برات
          </span>
        </h2>
        <Notice title="Read this with care" className="mb-6 mt-3">
          Scholars differ about this night. The narrations about it are shown below with the gradings of the named
          scholars exactly as the source gives them. Please ask a teacher you trust how to spend it.
        </Notice>
        <Suspense fallback={<div className="neu-raised h-72 motion-safe:animate-pulse" aria-label="Loading" />}>
          <Shaban />
        </Suspense>
      </section>

      <p className="mt-10 text-xs leading-5 text-muted">
        Quran text and translations: Quran Foundation. Hadith: the open Hadith API by Fawaz Ahmed with the gradings it
        carries, shown unaltered. Dates are calculated from the first night you set on Tonight and the moon-sighting
        shift you chose on the calendar.
      </p>
    </PageTransition>
  );
}

function Failed() {
  return <p className="neu-inset p-6 text-sm text-muted">This section could not be loaded. Please try again.</p>;
}

function Sub({ children }: { children: ReactNode }) {
  return <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-accent">{children}</h3>;
}

async function TensDuas() {
  const keys = ASHRAS.flatMap((a) => a.ayat);
  const verses = await getVerses(keys).catch(() => []);
  if (verses.length === 0) return <Failed />;
  return (
    <div className="grid gap-8">
      {ASHRAS.map((a) => (
        <article key={a.id} className="overflow-hidden rounded-[var(--radius-card)]" style={{ background: a.color.soft }}>
          <header className="px-5 py-4 sm:px-7" style={{ background: a.color.solid, color: "#fff" }}>
            <p className="font-display-tight text-xl font-semibold">
              {a.en} <span className="text-sm font-normal opacity-85">· nights {a.from} to {a.to}</span>
            </p>
            <p lang="ur" className="urdu-text">
              {a.ur}
            </p>
          </header>
          <div className="grid gap-5 p-4 sm:p-6 lg:grid-cols-2">
            {a.ayat.map((key) => {
              const verse = verses.find((v) => v.key === key);
              return verse ? <AyahBlock key={key} verse={verse} /> : null;
            })}
          </div>
        </article>
      ))}
    </div>
  );
}

async function Qadr() {
  const [dua, hadith] = await Promise.all([
    Promise.all(QADR_DUA.map((r) => getHadith(r.collection, r.number).catch(() => null))),
    Promise.all(QADR_HADITH.map((r) => getHadith(r.collection, r.number).catch(() => null))),
  ]);
  const verses = await getVerses(["97:1", "97:2", "97:3", "97:4", "97:5"]).catch(() => []);
  if (!dua.some(Boolean) && !hadith.some(Boolean)) return <Failed />;
  return (
    <div className="grid gap-8">
      <div>
        <Sub>What Allah says: Surah al-Qadr</Sub>
        <div className="grid gap-5 lg:grid-cols-2">
          {verses.map((v) => (
            <AyahBlock key={v.key} verse={v} />
          ))}
        </div>
      </div>
      <div>
        <Sub>The dua for that night</Sub>
        <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
          {dua.map((h) => (h ? <SourcedHadith key={`${h.collection}${h.number}`} hadith={h} /> : null))}
        </div>
      </div>
      <div>
        <Sub>Seeking it, and its reward</Sub>
        <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
          {hadith.map((h) => (h ? <SourcedHadith key={`${h.collection}${h.number}`} hadith={h} /> : null))}
        </div>
      </div>
    </div>
  );
}

async function Shaban() {
  const list = await Promise.all(SHABAN_HADITH.map((r) => getHadith(r.collection, r.number).catch(() => null)));
  if (!list.some(Boolean)) return <Failed />;
  return (
    <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
      {list.map((h) => (h ? <SourcedHadith key={`${h.collection}${h.number}`} hadith={h} /> : null))}
    </div>
  );
}
