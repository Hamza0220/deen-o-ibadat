"use client";

import Link from "next/link";
import { useId, useSyncExternalStore } from "react";
import { CalendarBlankIcon } from "@phosphor-icons/react";
import {
  EXPECTED_FIRST_NIGHT,
  nightOn,
  readTaraweehStart,
  saveTaraweehStart,
  TARAWEEH_START_KEY,
  TOTAL_NIGHTS,
} from "@/lib/ramadan";
import { cn } from "@/lib/cn";

const CHANGE_EVENT = "dio-taraweeh-start-change";

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === TARAWEEH_START_KEY) onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

const getServerSnapshot = (): string | null => null;

/**
 * The 30-night map plus "When did Taraweeh start?". The start date stays on
 * this device and decides which night "Tonight" opens.
 */
export function NightSetup({ night }: { night: number }) {
  const inputId = useId();
  const start = useSyncExternalStore(subscribe, readTaraweehStart, getServerSnapshot);
  const today = start ? nightOn(start) : null;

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
          return (
            <li key={n}>
              <Link
                href={`/tonight/${n}`}
                aria-current={current ? "page" : undefined}
                aria-label={`Night ${n}${n === today ? ", tonight" : ""}`}
                className={cn(
                  "grid aspect-square place-items-center rounded-full text-xs font-semibold transition-transform duration-200 hover:scale-105",
                  current ? "metal-gold" : "neu-inset text-muted hover:text-text",
                  n === today && !current && "ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface)]",
                )}
              >
                {n}
              </Link>
            </li>
          );
        })}
      </ol>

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
            : `Expected around ${new Date(`${EXPECTED_FIRST_NIGHT}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}, depending on the moon sighting where you live. Until you set it, the app shows a preview.`}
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
