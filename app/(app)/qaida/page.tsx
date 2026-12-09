import { Suspense } from "react";
import { PageTransition } from "@/components/app/PageTransition";
import { QaidaTutor } from "@/components/qaida/QaidaTutor";
import { TranslationToggle } from "@/components/tonight/TranslationToggle";
import { Notice } from "@/components/ui/Notice";
import { getQaidaLessons } from "@/lib/qaida/lessons";

export const metadata = {
  title: "Noorani Qaida tutor",
  description:
    "Learn to read step by step: listen to the Qari, say it yourself, compare, and move on. Letters, opening letters, words, then Al-Fatiha and Al-Ikhlas word by word.",
  other: { google: "notranslate" },
};

/** The Noorani Qaida tutor: the Qari reads, the learner repeats, then checks. Lessons come from the Quran's words. */
export default function QaidaPage() {
  return (
    <PageTransition>
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Learn to read</p>
          <h1 className="font-display-tight mt-2 text-[2.1rem] font-semibold leading-[1.1] sm:text-5xl">
            Noorani Qaida tutor
          </h1>
          <p lang="ur" className="urdu-text mt-1 text-2xl text-muted">
            نورانی قاعدہ: سنیں، پڑھیں، سیکھیں
          </p>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
            The Qari reads, you say it after him, then compare your voice with his. Press <b>Start the tutor</b> and it
            goes through the lesson for you, leaving a pause for you to repeat each one.
          </p>
        </div>
        <TranslationToggle className="self-start sm:self-auto" />
      </header>

      <Suspense fallback={<TutorSkeleton />}>
        <Lessons />
      </Suspense>

      <p className="mt-8 text-xs leading-5 text-muted">
        Every word, its meaning (Urdu and English) and the Qari&apos;s voice: Quran Foundation word-by-word recitation,
        shown and played unaltered. The words are chosen by counting and sorting only; nothing here is written or
        spoken by AI. Your recording stays in this page: it is never saved or sent anywhere, and is gone when you
        leave. Lesson progress stays on this device.
      </p>
    </PageTransition>
  );
}

async function Lessons() {
  const lessons = await getQaidaLessons().catch(() => []);
  if (lessons.length === 0) {
    return <Notice tone="info">The lessons could not be loaded right now. Please try again in a little while.</Notice>;
  }
  return <QaidaTutor lessons={lessons} />;
}

function TutorSkeleton() {
  return (
    <div className="grid gap-4" aria-busy="true" aria-label="Loading the lessons">
      <div className="flex gap-2 overflow-hidden">
        {[0, 1, 2].map((i) => (
          <div key={i} className="neu-raised-sm h-16 w-44 shrink-0 animate-pulse rounded-2xl" />
        ))}
      </div>
      <div className="h-96 animate-pulse rounded-[2rem] bg-[#1e1a4f]/80" />
    </div>
  );
}
