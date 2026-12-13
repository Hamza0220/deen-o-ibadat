"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { BuildingsIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import {
  MASJID_PACES,
  masjidPortionForNight,
  nightOn,
  readMasjidPace,
  readTaraweehStart,
  saveMasjidPace,
  subscribeMasjidPace,
  subscribeTaraweehStart,
  type MasjidPace,
} from "@/lib/ramadan";

const PACE_OPTIONS: { pace: MasjidPace; en: string; ur: string; hint: string }[] = [
  { pace: 30, en: "30 nights", ur: "۳۰ راتیں", hint: "1 para / night" },
  { pace: 27, en: "27 nights", ur: "۲۷ شب ختم", hint: "27th night khatam" },
  { pace: 20, en: "20 nights", ur: "۲۰ راتیں", hint: "1½ para / night" },
];

const readLiveNight = (): number | null => {
  const start = readTaraweehStart();
  return start ? nightOn(start) : null;
};

/**
 * Lets the reader match their local masjid's Taraweeh schedule (30, 27, or 20 nights)
 * and switch between both paras when a night spans across two juz.
 */
export function MasjidPaceCard({ currentJuz }: { currentJuz: number }) {
  const pace = useSyncExternalStore(subscribeMasjidPace, readMasjidPace, (): MasjidPace => 30);
  const liveNight = useSyncExternalStore(subscribeTaraweehStart, readLiveNight, () => null);

  // Find the first masjid night that recites `currentJuz` under this pace.
  const defaultMasjidNight = (() => {
    if (liveNight && liveNight <= pace) {
      const p = masjidPortionForNight(liveNight, pace);
      if (p.primaryJuz === currentJuz || p.secondJuz === currentJuz) return liveNight;
    }
    for (let n = 1; n <= pace; n++) {
      const p = masjidPortionForNight(n, pace);
      if (p.primaryJuz === currentJuz || p.secondJuz === currentJuz) return n;
    }
    return Math.min(currentJuz, pace);
  })();

  const [pickedNight, setPickedNight] = useState<number | null>(null);
  const activeMasjidNight = pickedNight && pickedNight <= pace ? pickedNight : defaultMasjidNight;
  const portion = masjidPortionForNight(activeMasjidNight, pace);

  return (
    <section aria-labelledby="masjid-pace-title" className="neu-raised mb-6 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="masjid-pace-title" className="flex items-center gap-2 text-base font-semibold">
            <BuildingsIcon size={18} className="text-accent" aria-hidden />
            <span data-tr-lang="en">Masjid Taraweeh pace</span>
            <span data-tr-lang="ur" lang="ur" className="urdu-text text-lg">
              مسجد میں تراویح کا ختم
            </span>
          </h2>
          <p className="mt-1 text-xs text-muted">
            Does your masjid finish the Quran on the 27th night or in 20 nights? Match their schedule here.
          </p>
        </div>

        <div role="radiogroup" aria-label="Masjid Taraweeh pace" className="neu-inset flex flex-wrap gap-1 p-1">
          {PACE_OPTIONS.map((opt) => (
            <button
              key={opt.pace}
              type="button"
              role="radio"
              aria-checked={pace === opt.pace}
              onClick={() => {
                setPickedNight(null);
                saveMasjidPace(opt.pace);
              }}
              className={cn(
                "min-h-10 cursor-pointer rounded-[0.65rem] px-3 py-1 text-left transition",
                pace === opt.pace ? "neu-raised-sm text-accent" : "text-muted hover:text-text",
              )}
            >
              <span className="block text-xs font-semibold">{opt.en}</span>
              <span className="block text-[10px] opacity-80">{opt.hint}</span>
            </button>
          ))}
        </div>
      </div>

      {pace !== 30 && (
        <div className="neu-inset mt-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
                Masjid Night {portion.night} of {MASJID_PACES.includes(pace) ? pace : 30}
              </p>
              <p className="mt-1 text-sm font-semibold">
                <span data-tr-lang="en">{portion.summaryEn}</span>
                <span data-tr-lang="ur" lang="ur" dir="rtl" className="urdu-text text-base font-normal">
                  {portion.summaryUr}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/tonight/${portion.primaryJuz}`}
                aria-current={portion.primaryJuz === currentJuz ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-10 items-center rounded-full px-3.5 text-xs font-semibold",
                  portion.primaryJuz === currentJuz ? "metal-gold" : "neu-raised-sm neu-press",
                )}
              >
                Open Juz {portion.primaryJuz}
              </Link>
              {portion.secondJuz && (
                <Link
                  href={`/tonight/${portion.secondJuz}`}
                  aria-current={portion.secondJuz === currentJuz ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-10 items-center rounded-full px-3.5 text-xs font-semibold",
                    portion.secondJuz === currentJuz ? "metal-gold" : "neu-raised-sm neu-press",
                  )}
                >
                  Open Juz {portion.secondJuz}
                </Link>
              )}
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1" role="navigation" aria-label="Masjid nights">
            <span className="shrink-0 text-xs text-muted">Night:</span>
            {Array.from({ length: pace }, (_, i) => {
              const n = i + 1;
              const p = masjidPortionForNight(n, pace);
              const selected = n === activeMasjidNight;
              return (
                <Link
                  key={n}
                  href={`/tonight/${p.primaryJuz}`}
                  onClick={() => setPickedNight(n)}
                  className={cn(
                    "grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-semibold",
                    selected ? "metal-gold" : "neu-raised-sm text-muted hover:text-text",
                  )}
                  aria-label={`Masjid night ${n}`}
                >
                  {n}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
