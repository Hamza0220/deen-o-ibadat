import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeftIcon } from "@phosphor-icons/react/ssr";
import { PageTransition } from "@/components/app/PageTransition";
import { TranslationToggle } from "@/components/tonight/TranslationToggle";
import { WordReview } from "@/components/tonight/WordReview";
import { Notice } from "@/components/ui/Notice";
import { getJuzVocabulary } from "@/lib/quran/juz-words";
import { isValidNight } from "@/lib/ramadan";

export const metadata = {
  title: "Tonight's words",
  description: "Learn the words heard most often in tonight's juz before Taraweeh, with their meanings in Urdu and English.",
  other: { google: "notranslate" },
};

/** Tonight's words: the most frequent words of the night's juz, to learn before Taraweeh. */
export default function TonightWordsPage({ params }: PageProps<"/tonight/[night]/words">) {
  return (
    <PageTransition>
      <Suspense fallback={<WordsSkeleton />}>
        <Words params={params} />
      </Suspense>
    </PageTransition>
  );
}

async function Words({ params }: { params: Promise<{ night: string }> }) {
  const night = Number((await params).night);
  if (!isValidNight(night)) notFound();

  const vocabulary = await getJuzVocabulary(night).catch(() => null);
  const share = vocabulary && vocabulary.totalWords > 0 ? Math.round((vocabulary.covered / vocabulary.totalWords) * 100) : 0;

  return (
    <>
      <Link
        href={`/tonight/${night}`}
        className="mb-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-muted hover:text-text"
      >
        <ArrowLeftIcon size={16} aria-hidden /> Night {night}
      </Link>
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Before Taraweeh</p>
          <h1 className="font-display-tight mt-2 text-4xl font-semibold sm:text-5xl">Tonight&apos;s words</h1>
          <p lang="ur" className="urdu-text mt-1 text-2xl text-muted">
            آج رات کے الفاظ
          </p>
          {vocabulary && (
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
              These {vocabulary.words.length} words come up most often in Juz {night}. Together they are{" "}
              <span className="font-semibold text-text">{share}%</span> of the{" "}
              {vocabulary.totalWords.toLocaleString("en")} words the imam will recite tonight, so knowing them helps you
              follow along.
            </p>
          )}
        </div>
        <TranslationToggle className="self-start sm:self-auto" />
      </header>

      {vocabulary && vocabulary.words.length > 0 ? (
        <WordReview words={vocabulary.words} />
      ) : (
        <Notice tone="info">Tonight&apos;s words could not be loaded right now. Please try again in a little while.</Notice>
      )}

      <p className="mt-8 text-xs leading-5 text-muted">
        Words, word-by-word meanings (Urdu and English) and word audio: Quran Foundation, shown unaltered. A word can
        carry a slightly different sense in different ayat; the meaning shown is the one given where it appears most
        often. The words are chosen by counting only. Your progress stays on this device.
      </p>
    </>
  );
}

function WordsSkeleton() {
  return (
    <div className="grid gap-6" aria-busy="true" aria-label="Loading tonight's words">
      <div className="h-24 w-72 animate-pulse rounded-2xl bg-raised" />
      <div className="neu-raised h-96 animate-pulse" />
    </div>
  );
}
