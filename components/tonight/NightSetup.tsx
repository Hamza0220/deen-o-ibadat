"use client";

import Link from "next/link";
import { useId, useSyncExternalStore } from "react";
import { CalendarBlankIcon, CheckIcon } from "@phosphor-icons/react";
import {
  EXPECTED_FIRST_NIGHT,
  nightOn,
  readTaraweehStart,
  saveTaraweehStart,
  subscribeTaraweehStart as subscribe,
  TARAWEEH_START_EVENT as CHANGE_EVENT,
  TOTAL_NIGHTS,
} from "@/lib/ramadan";
import { parseCompletedJuz, readKhatamRaw, subscribeKhatam } from "@/lib/tonight-progress";
import { cn } from "@/lib/cn";

const getServerSnapshot = (): string | null => null;
const readTodayNight = (): number | null => {
  const start = readTaraweehStart();
  return start ? nightOn(start) : null;
};

/**
 * The 30-night map plus "When did Taraweeh start?". The start date stays on
 * this device and decides which night "Tonight" opens.
 */
export function NightSetup({ night }: { night: number }) {
  const inputId = useId();
  const start = useSyncExternalStore(subscribe, readTaraweehStart, getServerSnapshot);
  const today = useSyncExternalStore(subscribe, readTodayNight, () => null);
  const khatamRaw = useSyncExternalStore(subscribeKhatam, readKhatamRaw, getServerSnapshot);
  const doneSet = new Set(khatamRaw === null ? [] : parseCompletedJuz(khatamRaw).juz);

  function update(value: string) {
    saveTaraweehStart(value || null);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  return (
    <div>
      <ol className="grid grid-cols-6 gap-2.5" aria-label="Nights of Ramadan">
        {Array.from({ length: TOTAL_NIGHTS }, (_, i) => {
          const n = i + 1;
          const current = n === night;
          const isDone = doneSet.has(n);
          return (
            <li key={n}>
              <Link
                href={`/tonight/${n}`}
                aria-current={current ? "page" : undefined}
                aria-label={`Night ${n}${n === today ? ", tonight" : ""}${isDone ? ", completed" : ""}`}
                className={cn(
                  "relative grid aspect-square place-items-center rounded-full text-xs font-semibold transition-transform duration-200 hover:scale-105",
                  current
                    ? "metal-gold"
                    : isDone
                      ? "neu-raised-sm border border-[var(--accent)]/45 text-accent"
                      : "neu-inset text-muted hover:text-text",
                  n === today && !current && "ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface)]",
                )}
              >
                <span>{n}</span>
                {isDone && !current && (
                  <CheckIcon size={9} weight="bold" className="absolute bottom-0.5 right-0.5 text-accent" aria-hidden />
                )}
              </Link>
            </li>
          );
        })}
      </ol>

      {doneSet.size > 0 && (
        <p className="mt-3 text-xs text-muted">
          <span className="font-semibold text-accent">{doneSet.size} of 30</span> nights completed ·{" "}
          <Link href="/tracker" className="underline-offset-4 hover:underline">
            Synced with your Khatam tracker
          </Link>
        </p>
      )}

      <div className="mt-6">
        <label htmlFor={inputId} className="flex items-center gap-2 text-sm font-semibold">
          <CalendarBlankIcon size={18} weight="light" className="text-accent" aria-hidden />
          When does Taraweeh start for you?
        </label>
        <input
          id={inputId}
          type="date"
          value={start ?? ""}
          onChange={(e) => update(e.target.value)}
          className="neu-inset mt-2 h-12 w-full px-4 text-sm text-text"
          aria-describedby={`${inputId}-help`}
        />
        <p id={`${inputId}-help`} className="mt-2 text-xs leading-5 text-muted">
          {start
            ? today
              ? `Tonight is night ${today}. Saved on this device only.`
              : "Ramadan has not started yet on this date, so you are seeing a preview."
            : `Expected around ${new Date(`${EXPECTED_FIRST_NIGHT}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}, depending on the moon sighting where you live. Until you set it, the app shows a preview.`}
        </p>
        {!start && (
          <button
            type="button"
            onClick={() => update(EXPECTED_FIRST_NIGHT)}
            className="mt-3 min-h-11 cursor-pointer text-sm font-semibold text-accent hover:underline"
          >
            Use the expected date
          </button>
        )}
        {today && today !== night && (
          <Link href={`/tonight/${today}`} className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-accent hover:underline">
            Go to tonight (night {today})
          </Link>
        )}
      </div>
    </div>
  );
}
