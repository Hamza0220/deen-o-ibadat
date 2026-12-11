import { Suspense } from "react";
import Link from "next/link";
import { ArrowSquareOutIcon, FilePdfIcon } from "@phosphor-icons/react/ssr";
import { PageTransition } from "@/components/app/PageTransition";
import { AyahBlock } from "@/components/quran/AyahBlock";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { getVerses } from "@/lib/quran/verses";

export const metadata = {
  title: "Fasting and health",
  description: "Official guidance on fasting and health from WHO, the British Islamic Medical Association and others.",
};

/**
 * Fasting and health: links to guidance from health organisations, nothing written by us. Each line under a link
 * only says what that page covers. Links were checked on 11 Dec 2026.
 */
type Source = { org: string; title: string; covers: string; href: string; pdf?: boolean };

const GROUPS: { id: string; title: string; urdu: string; sources: Source[] }[] = [
  {
    id: "everyone",
    title: "For everyone",
    urdu: "سب کے لیے",
    sources: [
      {
        org: "World Health Organization, Eastern Mediterranean",
        title: "Stay healthy during Ramadan",
        covers: "Eating, drinking water and staying active while fasting.",
        href: "https://www.emro.who.int/noncommunicable-diseases/campaigns/stay-healthy-during-ramadan.html",
      },
      {
        org: "World Health Organization, Eastern Mediterranean",
        title: "Ramadan 2026: A time for health. A time for giving",
        covers: "This year's Ramadan health campaign and its messages.",
        href: "https://www.emro.who.int/media/media-events/ramadan-2026.html",
      },
      {
        org: "Dubai Health Authority",
        title: "Ramadan health guideline",
        covers: "Guidance on suhoor, iftar and staying healthy while fasting.",
        href: "https://dha.gov.ae/uploads/032024/Ramadan%20guideline_EN2024323881.pdf",
        pdf: true,
      },
    ],
  },
  {
    id: "illness",
    title: "Long-term illness",
    urdu: "پرانی بیماری",
    sources: [
      {
        org: "British Islamic Medical Association",
        title: "Ramadan advice",
        covers: "Advice pages by Muslim doctors on fasting with different health conditions.",
        href: "https://britishima.org/ramadan/",
      },
      {
        org: "British Islamic Medical Association",
        title: "Chronic disease management during Ramadan",
        covers: "How patients and doctors can decide together about fasting with a long-term illness.",
        href: "https://britishima.org/advice/chronic-disease-management-during-ramadan/",
      },
    ],
  },
  {
    id: "diabetes",
    title: "Diabetes",
    urdu: "ذیابیطس",
    sources: [
      {
        org: "Diabetes UK",
        title: "Diabetes and Ramadan",
        covers: "Planning with your care team, checking blood sugar, and when to break the fast.",
        href: "https://www.diabetes.org.uk/ramadan",
      },
    ],
  },
];

const hostOf = (href: string) => new URL(href).hostname.replace(/^www\./, "");

export default function SehatPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow="Fasting and health · روزہ اور صحت"
        title="Fasting and your health"
        subtitle="Trusted guidance from health organisations, in one place. Deen o Ibadat does not give medical advice."
      />

      <Notice tone="gentle" title="Talk to your doctor first" className="mb-8">
        Please talk to your doctor before fasting if you are elderly, pregnant or nursing, have diabetes or another
        long-term illness, or take regular medicine. If you feel unwell while fasting, ask a doctor straight away. In
        an emergency, call your local emergency number.
      </Notice>

      <div className="grid gap-10">
        {GROUPS.map((group) => (
          <section key={group.id} aria-labelledby={`group-${group.id}`}>
            <h2 id={`group-${group.id}`} className="font-display-tight mb-4 text-2xl font-semibold">
              {group.title}{" "}
              <span lang="ur" className="urdu-text text-xl font-normal text-muted">
                {group.urdu}
              </span>
            </h2>
            <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {group.sources.map((s) => (
                <li key={s.href}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="neu-raised neu-press flex h-full min-h-40 flex-col gap-2 p-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <span className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">{s.org}</span>
                    <span className="text-lg font-semibold leading-snug">{s.title}</span>
                    <span className="text-sm leading-6 text-muted">{s.covers}</span>
                    <span className="mt-auto inline-flex flex-wrap items-center gap-1.5 pt-2 text-sm font-semibold">
                      {s.pdf && <FilePdfIcon size={16} aria-hidden />}
                      {hostOf(s.href)}
                      {s.pdf ? " (PDF)" : ""}
                      <ArrowSquareOutIcon size={15} aria-hidden />
                      <span className="sr-only">(opens in a new tab)</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <section
        aria-labelledby="ease-title"
        className="mt-12 grid gap-6 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] 2xl:items-start"
      >
        <div className="neu-raised p-6">
          <h2 id="ease-title" className="font-display-tight text-2xl font-semibold">
            If you cannot fast
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Keep a private list of the fasts you miss to make them up later, and work out fidya if fasting is not
            possible for you. Ask a scholar you trust about your own case.
          </p>
          <Link
            href="/qaza"
            className="metal-gold mt-4 inline-flex min-h-12 items-center rounded-[var(--radius-control)] px-5 font-semibold"
          >
            Missed fasts and fidya
          </Link>
        </div>
        <Suspense fallback={<div className="neu-raised h-72 motion-safe:animate-pulse" aria-label="Loading" />}>
          <Ease />
        </Suspense>
      </section>

      <p className="mt-10 text-xs leading-5 text-muted">
        These links open the organisations&apos; own websites; we do not copy or change their advice. Links checked on
        11 December 2026. Quran text and translation: Quran Foundation.
      </p>
    </PageTransition>
  );
}

/** 2:185, "Allah intends for you ease", from Quran Foundation, unaltered. */
async function Ease() {
  const [verse] = await getVerses(["2:185"]).catch(() => []);
  if (!verse) return null;
  return (
    <article>
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-accent">Allah wants ease for you</h3>
      <AyahBlock verse={verse} />
    </article>
  );
}
