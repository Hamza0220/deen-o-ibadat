"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ArrowRightIcon, CheckIcon, HeadphonesIcon, MoonStarsIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/Button";
import { IconBadge } from "@/components/ui/IconBadge";
import { cn } from "@/lib/cn";
import {
  masjidPortionForNight,
  nightOn,
  readMasjidPace,
  readTaraweehStart,
  subscribeMasjidPace,
  subscribeTaraweehStart,
  TOTAL_NIGHTS,
  type MasjidPace,
} from "@/lib/ramadan";
import { parseCompletedJuz, readKhatamRaw, subscribeKhatam } from "@/lib/tonight-progress";

export type JuzSummary = {
  number: number;
  range: string;
  versesCount: number;
};

const readLiveNight = (): number | null => {
  const start = readTaraweehStart();
  return start ? nightOn(start) : null;
};

/**
 * Live Tonight hero card + interactive 30-night map on the Home Dashboard.
 * Follows the reader's Taraweeh start date, Masjid Pace (30/27/20 nights),
 * and active profile's completed juz/nights.
 */
export function DashboardTonight({ juzs }: { juzs: JuzSummary[] }) {
  const liveNight = useSyncExternalStore(subscribeTaraweehStart, readLiveNight, () => null);
  const pace = useSyncExternalStore(subscribeMasjidPace, readMasjidPace, (): MasjidPace => 30);
  const khatamRaw = useSyncExternalStore(subscribeKhatam, readKhatamRaw, () => null);

  const doneList = khatamRaw === null ? [] : parseCompletedJuz(khatamRaw).juz;
  const doneSet = new Set(doneList);

  // Pick tonight's live night when inside Ramadan; otherwise the next uncompleted juz (or 1).
  const firstUnread = Array.from({ length: TOTAL_NIGHTS }, (_, i) => i + 1).find((n) => !doneSet.has(n)) ?? 1;
  const displayNight = liveNight ?? firstUnread;
  const portion = masjidPortionForNight(displayNight, pace);
  const primaryJuz = juzs.find((j) => j.number === portion.primaryJuz) ?? juzs[0];
  const secondJuz = portion.secondJuz ? juzs.find((j) => j.number === portion.secondJuz) : null;

  const eyebrow = liveNight
    ? `Tonight · Night ${liveNight} of Ramadan`
    : doneSet.size > 0
      ? `Up next · ${doneSet.size} of 30 completed`
      : "Tonight · preview";

  return (
    <>
      {/* Tonight: the main card */}
      <section aria-labelledby="tonight-title" className="neu-raised grain bg-raised p-6 sm:p-8 lg:col-span-2">
        <div className="relative z-[2] flex h-full flex-col">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{eyebrow}</p>
              <h2 id="tonight-title" className="font-display-tight mt-2 text-4xl font-semibold sm:text-5xl">
                Night {displayNight} ·{" "}
                {portion.secondJuz ? `Juz ${portion.primaryJuz}–${portion.secondJuz}` : `Juz ${portion.primaryJuz}`}
              </h2>
              {pace !== 30 && (
                <p className="mt-1.5 text-xs font-semibold text-accent">
                  <span data-tr-lang="en">{portion.summaryEn}</span>
                  <span data-tr-lang="ur" lang="ur" className="urdu-text text-sm font-normal">
                    {portion.summaryUr}
                  </span>
                </p>
              )}
              {primaryJuz && (
                <p className="mt-2 text-sm text-muted">
                  {primaryJuz.range}
                  {secondJuz ? ` · then ${secondJuz.range}` : ` · ${primaryJuz.versesCount} ayat`}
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
              <p className="text-sm font-semibold">Tonight&apos;s brief, vocabulary &amp; family cards</p>
              <p className="text-xs text-muted">Read or listen before Taraweeh, then put your phone away to pray.</p>
            </div>
          </div>

          <div className="mt-auto flex flex-col gap-3 pt-7 sm:flex-row">
            <Button href={`/tonight/${portion.primaryJuz}`} variant="gold" className="rounded-full">
              Open tonight&apos;s brief
              <ArrowRightIcon size={16} weight="bold" aria-hidden />
            </Button>
            <Button href="/quran" variant="neu" className="rounded-full">
              Read the Quran
            </Button>
          </div>
        </div>
      </section>

      {/* Interactive 30-night map synced with Tonight & Tracker */}
      <section aria-labelledby="nights-title" className="neu-raised p-6">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="nights-title" className="text-lg font-semibold">
            Your 30 nights
          </h2>
          {doneSet.size > 0 && <span className="text-xs font-semibold text-accent">{doneSet.size}/30 done</span>}
        </div>
        <p className="mt-1 text-sm text-muted">Tap any night to open its juz. No streaks, no pressure.</p>
        <ol className="mt-5 grid grid-cols-6 gap-2.5" aria-label="Nights of Ramadan">
          {Array.from({ length: TOTAL_NIGHTS }, (_, i) => {
            const n = i + 1;
            const isActive = n === portion.primaryJuz;
            const isDone = doneSet.has(n);
            return (
              <li key={n}>
                <Link
                  href={`/tonight/${n}`}
                  aria-label={`Night ${n}${isActive ? ", current" : ""}${isDone ? ", completed" : ""}`}
                  className={cn(
                    "relative grid aspect-square place-items-center rounded-full text-[0.7rem] font-semibold transition-transform duration-150 hover:scale-105",
                    isActive
                      ? "metal-gold"
                      : isDone
                        ? "neu-raised-sm border border-[var(--accent)]/45 text-accent"
                        : "neu-inset text-muted hover:text-text",
                  )}
                >
                  <span>{n}</span>
                  {isDone && !isActive && (
                    <CheckIcon size={8} weight="bold" className="absolute bottom-0.5 right-0.5 text-accent" aria-hidden />
                  )}
                </Link>
              </li>
            );
          })}
        </ol>
      </section>
    </>
  );
}
