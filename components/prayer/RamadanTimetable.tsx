"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { CalendarDotsIcon, CheckIcon, CopyIcon, PrinterIcon } from "@phosphor-icons/react";
import { HijriOffsetControl, useHijriOffset } from "@/components/calendar/HijriOffsetControl";
import { cn } from "@/lib/cn";
import { addDays, hijriOf, monthStart, todayUtc } from "@/lib/hijri";
import { METHODS, formatTime, timesForCalendarDay } from "@/lib/prayer";
import { readTaraweehStart, subscribeTaraweehStart } from "@/lib/ramadan";
import { usePrayerSettings } from "./hooks";

const noopSubscribe = () => () => {};
const readTodayIso = () => todayUtc().toISOString().slice(0, 10);

const dateCol = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const ASHRA_LABELS: Record<number, { en: string; ur: string }> = {
  1: { en: "First ten", ur: "پہلا عشرہ" },
  11: { en: "Second ten", ur: "دوسرا عشرہ" },
  21: { en: "Last ten", ur: "آخری عشرہ" },
};

/**
 * 30-day Ramadan Sehri, Iftar & prayer timetable calculated on the device
 * for the user's chosen city/location, calculation method, and moon-sighting date.
 */
export function RamadanTimetable({ className }: { className?: string }) {
  const settings = usePrayerSettings();
  const offset = useHijriOffset();
  const todayIso = useSyncExternalStore(noopSubscribe, readTodayIso, () => null);
  const savedTaraweehStart = useSyncExternalStore(subscribeTaraweehStart, readTaraweehStart, () => null);
  const [showAllPrayers, setShowAllPrayers] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!settings || !todayIso) {
    return <div className={cn("neu-raised h-96 motion-safe:animate-pulse", className)} aria-hidden />;
  }

  const today = new Date(`${todayIso}T00:00:00Z`);
  const hijriToday = hijriOf(today, offset);
  const ramadanYear = hijriToday.month > 9 ? hijriToday.year + 1 : hijriToday.year;
  // If the user explicitly set their first Taraweeh evening on Tonight, Roza 1 is the next morning.
  const fast1 = savedTaraweehStart
    ? addDays(new Date(`${savedTaraweehStart}T00:00:00Z`), 1)
    : monthStart({ year: ramadanYear, month: 9 }, offset);

  const rows = Array.from({ length: 30 }, (_, idx) => {
    const roza = idx + 1;
    const day = addDays(fast1, idx);
    const iso = day.toISOString().slice(0, 10);
    const times = timesForCalendarDay(settings, day);
    return {
      roza,
      iso,
      dateLabel: dateCol.format(day),
      isFriday: day.getUTCDay() === 5,
      isToday: iso === todayIso,
      isOddLastTen: roza >= 21 && roza % 2 === 1,
      times,
    };
  });

  async function copyTimetable() {
    if (!settings) return;
    const header = `Ramadan ${ramadanYear} AH · ${settings.place.name} (${METHODS[settings.method]}, ${settings.asr === "hanafi" ? "Hanafi" : "Shafi'i"} Asr)`;
    const lines = rows.map((r) => {
      const base = `Roza ${String(r.roza).padStart(2, "0")} (${r.dateLabel}): Sehri ends ${formatTime(r.times.fajr, settings.place)} · Iftar ${formatTime(r.times.maghrib, settings.place)}`;
      if (!showAllPrayers) return base;
      return `${base} · Dhuhr ${formatTime(r.times.dhuhr, settings.place)} · Asr ${formatTime(r.times.asr, settings.place)} · Isha ${formatTime(r.times.isha, settings.place)}`;
    });
    const text = [header, ...lines, `${window.location.origin}/prayer`].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked or unavailable.
    }
  }

  return (
    <section aria-labelledby="ramadan-timetable-title" className={cn("neu-raised p-5 sm:p-7", className)}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            <CalendarDotsIcon size={15} aria-hidden />
            Ramadan {ramadanYear} AH
          </p>
          <h2 id="ramadan-timetable-title" className="font-display-tight mt-1 text-2xl font-semibold sm:text-3xl">
            30-day Sehri &amp; Iftar timetable{" "}
            <span lang="ur" dir="rtl" className="urdu-text text-xl font-normal text-muted">
              رمضان سحری و افطار نقشہ
            </span>
          </h2>
          <p className="mt-1 text-sm text-muted">
            {settings.place.name} · {METHODS[settings.method]} · {settings.asr === "hanafi" ? "Hanafi" : "Shafi'i"} Asr
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div role="radiogroup" aria-label="Timetable columns" className="neu-inset flex gap-1 p-1">
            <button
              type="button"
              role="radio"
              aria-checked={!showAllPrayers}
              onClick={() => setShowAllPrayers(false)}
              className={cn(
                "min-h-10 cursor-pointer rounded-[0.6rem] px-3 text-xs font-semibold",
                !showAllPrayers ? "neu-raised-sm text-accent" : "text-muted hover:text-text",
              )}
            >
              Sehri &amp; Iftar
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={showAllPrayers}
              onClick={() => setShowAllPrayers(true)}
              className={cn(
                "min-h-10 cursor-pointer rounded-[0.6rem] px-3 text-xs font-semibold",
                showAllPrayers ? "neu-raised-sm text-accent" : "text-muted hover:text-text",
              )}
            >
              All 5 prayers
            </button>
          </div>

          <button
            type="button"
            onClick={() => void copyTimetable()}
            className="neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold"
          >
            {copied ? (
              <>
                <CheckIcon size={15} weight="bold" className="text-accent" aria-hidden />
                <span className="text-accent">Copied</span>
              </>
            ) : (
              <>
                <CopyIcon size={15} aria-hidden />
                <span>Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold"
          >
            <PrinterIcon size={15} aria-hidden />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* Moon sighting / start date bar */}
      <div className="neu-inset mt-5 flex flex-wrap items-center justify-between gap-3 p-3.5">
        {savedTaraweehStart ? (
          <>
            <p className="text-xs leading-5 text-muted">
              Following the first Taraweeh night you set (<span className="font-semibold text-text">{savedTaraweehStart}</span>), so
              Roza 1 starts the morning after.
            </p>
            <Link
              href="/tonight"
              className="neu-raised-sm neu-press inline-flex min-h-10 items-center rounded-full px-3.5 text-xs font-semibold text-accent"
            >
              Change on Tonight
            </Link>
          </>
        ) : (
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <p className="text-xs leading-5 text-muted">
              Moon seen a day early or late where you live? Adjust the calendar date:
            </p>
            <HijriOffsetControl />
          </div>
        )}
      </div>

      <div className="mt-5 overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[26rem] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-line bg-[color-mix(in_oklab,var(--accent)_7%,transparent)] text-xs font-semibold uppercase tracking-wide text-muted">
              <th scope="col" className="px-3.5 py-3">
                Roza
              </th>
              <th scope="col" className="px-3.5 py-3">
                Date
              </th>
              <th scope="col" className="px-3.5 py-3">
                Sehri ends
              </th>
              {showAllPrayers && (
                <>
                  <th scope="col" className="px-3.5 py-3">
                    Sunrise
                  </th>
                  <th scope="col" className="px-3.5 py-3">
                    Dhuhr
                  </th>
                  <th scope="col" className="px-3.5 py-3">
                    Asr
                  </th>
                </>
              )}
              <th scope="col" className="px-3.5 py-3">
                Iftar
              </th>
              {showAllPrayers && (
                <th scope="col" className="px-3.5 py-3">
                  Isha
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {rows.map((r) => {
              const ashra = ASHRA_LABELS[r.roza];
              return (
                <tr
                  key={r.roza}
                  aria-current={r.isToday ? "date" : undefined}
                  className={cn(
                    "transition-colors",
                    r.isToday
                      ? "bg-[color-mix(in_oklab,var(--accent)_14%,transparent)] font-semibold"
                      : "hover:bg-[color-mix(in_oklab,var(--accent)_4%,transparent)]",
                  )}
                >
                  <td className="whitespace-nowrap px-3.5 py-3 tabular-nums">
                    <span className="font-semibold text-accent">{r.roza}</span>
                    {r.isToday && (
                      <span className="ml-2 rounded-full bg-[var(--accent)] px-2 py-0.5 text-[10px] font-bold text-white">
                        Today
                      </span>
                    )}
                    {ashra && !r.isToday && (
                      <span className="ml-2 text-[11px] font-medium text-muted">· {ashra.en}</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-3 text-muted">
                    <span>{r.dateLabel}</span>
                    {r.isFriday && (
                      <span className="ml-1.5 text-[11px] font-semibold text-accent" title="Friday">
                        · Jumu&apos;ah
                      </span>
                    )}
                    {r.isOddLastTen && (
                      <span className="ml-1.5 text-[11px] font-semibold text-accent" title="Last ten odd night">
                        · ★
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-3 font-semibold tabular-nums">
                    {formatTime(r.times.fajr, settings.place)}
                  </td>
                  {showAllPrayers && (
                    <>
                      <td className="whitespace-nowrap px-3.5 py-3 tabular-nums text-muted">
                        {formatTime(r.times.sunrise, settings.place)}
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-3 tabular-nums">
                        {formatTime(r.times.dhuhr, settings.place)}
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-3 tabular-nums">
                        {formatTime(r.times.asr, settings.place)}
                      </td>
                    </>
                  )}
                  <td className="whitespace-nowrap px-3.5 py-3 font-semibold tabular-nums text-accent">
                    {formatTime(r.times.maghrib, settings.place)}
                  </td>
                  {showAllPrayers && (
                    <td className="whitespace-nowrap px-3.5 py-3 tabular-nums">
                      {formatTime(r.times.isha, settings.place)}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-xs leading-5 text-muted">
        Whether Ramadan has 29 or 30 fasts depends on the Shawwal moon sighting where you live. If your local mosque&apos;s
        timetable differs by a minute or two, follow your mosque.
      </p>
    </section>
  );
}
