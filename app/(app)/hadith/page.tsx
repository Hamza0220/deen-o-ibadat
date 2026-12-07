import { Suspense } from "react";
import { PageTransition } from "@/components/app/PageTransition";
import { HadithCard } from "@/components/hadith/HadithCard";
import { HadithStreak } from "@/components/hadith/HadithStreak";
import { TranslationToggle } from "@/components/tonight/TranslationToggle";
import { PageHeader } from "@/components/ui/PageHeader";
import { getDailyHadith } from "@/lib/hadith";

export const metadata = { title: "Hadith of the day" };

/** One hadith a day, chosen by the Islamic month, and a gentle reading streak. */
export default function HadithPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow="Hadith of the day"
        title="One hadith, every day"
        subtitle="From Sahih al-Bukhari, on the theme of the Islamic month: fasting in Ramadan, Laylat al-Qadr in the last ten nights, Hajj in Dhul Hijjah."
      />
      <div className="mb-5 flex justify-end">
        <TranslationToggle />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Suspense fallback={<div className="neu-raised h-96 motion-safe:animate-pulse" aria-label="Loading hadith" />}>
            <TodayHadith />
          </Suspense>
        </div>
        <section aria-labelledby="streak-title" className="neu-raised content-start p-6">
          <h2 id="streak-title" className="mb-4 font-semibold">
            Your reading streak
          </h2>
          <HadithStreak />
        </section>
      </div>
    </PageTransition>
  );
}

async function TodayHadith() {
  const hadith = await getDailyHadith().catch(() => null);
  if (!hadith) {
    return (
      <p className="neu-inset p-6 text-sm text-muted">
        Today&apos;s hadith could not be loaded. Please check your connection and try again.
      </p>
    );
  }
  return <HadithCard hadith={hadith} />;
}
