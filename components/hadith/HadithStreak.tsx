"use client";

import { useState, useSyncExternalStore } from "react";
import { CheckIcon, FlameIcon } from "@phosphor-icons/react";
import {
  HADITH_DAYS_EVENT,
  HADITH_DAYS_KEY,
  markTodayRead,
  parseDays,
  readDaysRaw,
  streakStats,
  type StreakStats,
} from "@/lib/hadith-streak";
import { subscribeProfiles } from "@/lib/profiles";
import { cn } from "@/lib/cn";

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => event.key?.startsWith(HADITH_DAYS_KEY) && onChange();
  const offProfiles = subscribeProfiles(onChange);
  window.addEventListener(HADITH_DAYS_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    offProfiles();
    window.removeEventListener(HADITH_DAYS_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

const noop = () => () => {};

/** Before the page is running in the browser: an empty week. */
const EMPTY: StreakStats = {
  current: 0,
  best: 0,
  total: 0,
  readToday: false,
  week: Array.from({ length: 7 }, (_, i) => ({ date: `d${i}`, read: false, isToday: i === 6 })),
};

/**
 * The daily hadith streak: days in a row the reader has read the hadith of
 * the day. Gentle on purpose: a missed day simply starts a new streak.
 * Saved on this device only.
 */
export function HadithStreak({ compact = false, className }: { compact?: boolean; className?: string }) {
  const raw = useSyncExternalStore(subscribe, readDaysRaw, () => "[]");
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const [saveFailed, setSaveFailed] = useState(false);
  // Only the browser knows today's date, so nothing date-based runs on the server.
  const stats = mounted ? streakStats(parseDays(raw)) : EMPTY;
  const current = stats.current;
  const week = stats.week;

  return (
    <div className={cn("min-w-0", className)}>
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "grid h-12 w-12 shrink-0 place-items-center rounded-full",
            current > 0 ? "metal-gold" : "neu-inset text-muted",
          )}
        >
          <FlameIcon size={22} weight={current > 0 ? "fill" : "regular"} aria-hidden />
        </span>
        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="font-semibold">
            <span data-tr-lang="ur" lang="ur" className="urdu-text">
              {current} دن مسلسل
            </span>
            <span data-tr-lang="en">
              {current} day{current === 1 ? "" : "s"} in a row
            </span>
          </p>
          <p className="text-xs text-muted">
            Best {stats.best} · {stats.total} read in all
          </p>
        </div>
      </div>

      <ol className="mt-4 grid grid-cols-7 gap-1.5" aria-label="The last 7 days">
        {week.map((day) => (
          <li key={day.date} className="text-center">
            <span
              className={cn(
                "mx-auto grid aspect-square w-full max-w-9 place-items-center rounded-full",
                day.read ? "metal-gold" : "neu-inset",
                day.isToday && !day.read && "ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--bg)]",
              )}
              aria-label={`${day.isToday ? "Today" : day.date}: ${day.read ? "read" : "not read"}`}
            >
              {day.read && <CheckIcon size={14} weight="bold" aria-hidden />}
            </span>
          </li>
        ))}
      </ol>

      {!compact && (
        <div className="mt-4">
          {stats.readToday ? (
            <p className="neu-inset flex min-h-12 items-center justify-center gap-2 px-4 text-sm font-semibold text-accent">
              <CheckIcon size={16} weight="bold" aria-hidden />
              <span data-tr-lang="ur" lang="ur" className="urdu-text">
                آج کی حدیث پڑھ لی
              </span>
              <span data-tr-lang="en">Today&apos;s hadith is read</span>
            </p>
          ) : (
            <button
              type="button"
              onClick={() => setSaveFailed(!markTodayRead())}
              className="metal-gold inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 font-semibold"
            >
              <CheckIcon size={18} weight="bold" aria-hidden />
              <span data-tr-lang="ur" lang="ur" className="urdu-text">
                میں نے آج کی حدیث پڑھ لی
              </span>
              <span data-tr-lang="en">I have read today&apos;s hadith</span>
            </button>
          )}
          {saveFailed && (
            <p role="alert" className="mt-2 text-sm text-muted">
              This browser could not save it (private mode?). The streak is kept on this device only.
            </p>
          )}
          <p className="mt-2 text-xs text-muted">
            Saved on this device only. Missed a day? No problem: a new streak starts the next time you read.
          </p>
        </div>
      )}
    </div>
  );
}
