import Link from "next/link";
import { Suspense } from "react";
import { cacheLife } from "next/cache";
import {
  ArrowRightIcon,
  BookOpenTextIcon,
  ChatsCircleIcon,
  ForkKnifeIcon,
  HeadphonesIcon,
  MoonStarsIcon,
  ScrollIcon,
} from "@phosphor-icons/react/ssr";
import { InstallApp } from "@/components/app/InstallApp";
import { AsaanAutoOpen } from "@/components/asaan/AsaanStartSwitch";
import { QuickActions } from "@/components/app/QuickActions";
import { TodayHeader } from "@/components/app/TodayHeader";
import { PageTransition } from "@/components/app/PageTransition";
import { HadithCard } from "@/components/hadith/HadithCard";
import { HadithStreak } from "@/components/hadith/HadithStreak";
import { NoorWorldCard } from "@/components/kids/NoorWorldCard";
import { ContinueReading } from "@/components/quran/ContinueReading";
import { PrayerTimes } from "@/components/prayer/PrayerTimes";
import { RamadanCountdown } from "@/components/ramadan/RamadanCountdown";
import { AyahBlock } from "@/components/quran/AyahBlock";
import { Button } from "@/components/ui/Button";
import { IconBadge } from "@/components/ui/IconBadge";
import { describeJuz, getChapters, getJuzs } from "@/lib/quran/structure";
import { getDailyHadith } from "@/lib/hadith";
import { getVerse } from "@/lib/quran/verses";

export const metadata = { title: "Home" };

/**
 * Keys for "Ayah of the day", chosen for their meaning (Ramadan, the Quran,
 * reflection, mercy). The text always comes from the API.
 */
const DAILY_KEYS = ["2:183", "2:185", "2:186", "97:1", "38:29", "17:9", "39:53", "13:28", "2:286", "94:5", "20:114", "73:4"];

/** Changes once a day; cached so every visitor sees the same ayah that day. */
async function getAyahOfTheDay() {
  "use cache";
  cacheLife({ revalidate: 60 * 60, expire: 60 * 60 * 24 });
  const day = Math.floor(Date.now() / 86_400_000);
  return getVerse(DAILY_KEYS[day % DAILY_KEYS.length]);
}

export default async function DashboardPage() {
  const [juzs, chapters, ayah] = await Promise.all([
    getJuzs(),
    getChapters(),
    getAyahOfTheDay().catch(() => null),
  ]);

  // Ramadan has not started yet, so the app runs in preview mode on night 1.
  const night = 1;
  const juz = juzs.find((j) => j.number === night);

  return (
    <PageTransition>
      {/* Devices set to "open Asaan mode" go there from Home */}
      <AsaanAutoOpen />

      {/* Phones open like an app: the day's greeting and dates first */}
      <TodayHeader className="mb-5 sm:hidden" />

      {/* The welcome to Ramadan; on wide screens it lives in the right-hand rail instead */}
      <RamadanCountdown variant="compact" className="mb-6 xl:hidden" />

      {/* Phones: one-tap shortcuts, like an app's home screen */}
      <QuickActions className="mb-7 sm:hidden" />

      <header className="mb-8 hidden sm:block">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Assalamu alaikum</p>
        <h1 className="font-display-tight mt-2 text-4xl font-semibold text-balance sm:text-5xl">
          Your Ramadan, all in one place.
        </h1>
        <p className="mt-3 text-sm text-muted">
          Preview mode. Ramadan 2027 is expected to begin around 8 February.
        </p>
      </header>

      {/* Only shows when the browser can install the app in one tap */}
      <InstallApp onlyWhenInstallable className="neu-raised mb-6 p-5 lg:hidden" />

      {/* Where the reader stopped in the mushaf (shows only after reading a page) */}
      <ContinueReading />

      {/* Next prayer, Sehri and Iftar: what people check most, so it comes first */}
      <section aria-label="Prayer times" className="neu-raised mb-6 p-5 sm:p-6">
        <PrayerTimes compact />
      </section>

      {/* The children's own section, in plain sight for the family */}
      <NoorWorldCard variant="feature" className="mb-6" />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Tonight: the main card (skeuomorphic paper) */}
        <section aria-labelledby="tonight-title" className="neu-raised grain bg-raised p-6 sm:p-8 lg:col-span-2">
          <div className="relative z-[2] flex h-full flex-col">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Tonight · preview</p>
                <h2 id="tonight-title" className="font-display-tight mt-2 text-4xl font-semibold sm:text-5xl">
                  Night {night} · Juz {night}
                </h2>
                {juz && (
                  <p className="mt-2 text-sm text-muted">
                    {describeJuz(juz, chapters)} · {juz.versesCount} ayat
                  </p>
                )}
              </div>
              <IconBadge size="lg">
                <MoonStarsIcon size={28} weight="duotone" />
              </IconBadge>
            </div>

            <div className="neu-inset mt-6 flex items-center gap-4 p-3.5">
              <span className="metal-gold grid h-12 w-12 shrink-0 place-items-center rounded-full">
                <HeadphonesIcon size={20} weight="regular" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">Tonight&apos;s brief</p>
                <p className="text-xs text-muted">Read or listen in about three minutes, before Taraweeh.</p>
              </div>
            </div>

            <div className="mt-auto flex flex-col gap-3 pt-7 sm:flex-row">
              <Button href="/tonight" variant="gold" className="rounded-full">
                Open tonight&apos;s brief
                <ArrowRightIcon size={16} weight="bold" aria-hidden />
              </Button>
              <Button href="/quran" variant="neu" className="rounded-full">
                Read the Quran
              </Button>
            </div>
          </div>
        </section>

        {/* 30 nights (progress tracking arrives with the Tonight page) */}
        <section aria-labelledby="nights-title" className="neu-raised p-6">
          <h2 id="nights-title" className="text-lg font-semibold">Your 30 nights</h2>
          <p className="mt-1 text-sm text-muted">No pressure. Catch up whenever you return.</p>
          <ol className="mt-5 grid grid-cols-6 gap-2.5" aria-label="Nights of Ramadan">
            {Array.from({ length: 30 }, (_, i) => (
              <li key={i}>
                <span
                  className={`grid aspect-square place-items-center rounded-full text-[0.65rem] font-semibold ${
                    i + 1 === night ? "metal-gold" : "neu-inset text-muted"
                  }`}
                  aria-label={i + 1 === night ? `Night ${i + 1}, tonight` : `Night ${i + 1}`}
                >
                  {i + 1}
                </span>
              </li>
            ))}
          </ol>
        </section>

        {/* Ayah of the day */}
        {ayah && (
          <section aria-label="Ayah of the day" className="lg:col-span-2">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-accent">Ayah of the day</p>
            <AyahBlock verse={ayah} />
          </section>
        )}

        {/* Daily hadith streak */}
        <section aria-labelledby="streak-title" className="neu-raised content-start p-6">
          <h2 id="streak-title" className="text-lg font-semibold">
            Hadith streak
          </h2>
          <HadithStreak compact className="mt-4" />
          <Button href="/hadith" variant="gold" className="mt-5 w-full rounded-full">
            Read today&apos;s hadith
            <ArrowRightIcon size={16} weight="bold" aria-hidden />
          </Button>
        </section>

        {/* Hadith of the day */}
        <section aria-label="Hadith of the day" className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Hadith of the day</p>
            <Link href="/hadith" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent">
              Read in full <ArrowRightIcon size={14} weight="bold" aria-hidden />
            </Link>
          </div>
          <Suspense fallback={<div className="neu-raised h-72 motion-safe:animate-pulse" aria-label="Loading hadith" />}>
            <DashboardHadith />
          </Suspense>
        </section>

        {/* Quick links */}
        <section aria-label="More" className="grid content-start gap-4">
          <QuickLink href="/quran" title="Read the Quran" text="Choose your mushaf layout" Icon={BookOpenTextIcon} />
          <QuickLink href="/iftar" title="Iftar Table" text="Share iftar with your community" Icon={ForkKnifeIcon} />
          <QuickLink href="/ask" title="Ask a Teacher" text="Volunteer teachers answer" Icon={ChatsCircleIcon} />
          <QuickLink href="/hadith" title="Hadith of the day" text="Sahih al-Bukhari, Urdu and English" Icon={ScrollIcon} />
        </section>
      </div>
    </PageTransition>
  );
}

async function DashboardHadith() {
  const hadith = await getDailyHadith().catch(() => null);
  if (!hadith) return <p className="neu-inset p-6 text-sm text-muted">Today&apos;s hadith could not be loaded.</p>;
  return <HadithCard hadith={hadith} compact />;
}

function QuickLink({
  href,
  title,
  text,
  Icon,
}: {
  href: string;
  title: string;
  text: string;
  Icon: typeof BookOpenTextIcon;
}) {
  return (
    <Link href={href} className="neu-raised neu-press group flex items-center gap-4 p-4">
      <IconBadge>
        <Icon size={22} weight="light" />
      </IconBadge>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="block text-sm text-muted">{text}</span>
      </span>
      <ArrowRightIcon
        size={18}
        weight="bold"
        className="text-muted transition-transform duration-200 group-hover:translate-x-1"
        aria-hidden
      />
    </Link>
  );
}
