"use client";

import { useState, useSyncExternalStore } from "react";
import { CheckIcon, XIcon } from "@phosphor-icons/react";
import { adultKey, subscribeProfiles } from "@/lib/profiles";
import { cn } from "@/lib/cn";

/**
 * Two personal trackers, kept on this device only:
 * - Khatam: which of the 30 juz are read, and how many full readings are done.
 * - Fasts: each day of Ramadan marked as fasted or missed (to make up later).
 */

const KHATAM_KEY = "dio:v1:khatam";
const ROZA_KEY = "dio:v1:roza";
const EVENT = "dio-tracker-change";

type Khatam = { juz: number[]; completed: number };
type DayMark = "fasted" | "missed";
type Roza = Record<string, Record<string, DayMark>>; // hijri year → day → mark

function readKey(key: string): string {
  try {
    return window.localStorage.getItem(adultKey(key)) ?? "";
  } catch {
    return "";
  }
}

function writeKey(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(adultKey(key), JSON.stringify(value));
    window.dispatchEvent(new Event(EVENT));
    return true;
  } catch {
    return false;
  }
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) =>
    (e.key?.startsWith(KHATAM_KEY) || e.key?.startsWith(ROZA_KEY)) && onChange();
  const offProfiles = subscribeProfiles(onChange);
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    offProfiles();
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function parseKhatam(raw: string): Khatam {
  try {
    const v = JSON.parse(raw) as Partial<Khatam>;
    const juz = Array.isArray(v.juz) ? [...new Set(v.juz.filter((n) => Number.isInteger(n) && n >= 1 && n <= 30))] : [];
    const completed = Number.isInteger(v.completed) && (v.completed as number) >= 0 ? (v.completed as number) : 0;
    return { juz, completed };
  } catch {
    return { juz: [], completed: 0 };
  }
}

function parseRoza(raw: string): Roza {
  try {
    const v = JSON.parse(raw) as unknown;
    if (!v || typeof v !== "object") return {};
    const out: Roza = {};
    for (const [year, days] of Object.entries(v as Record<string, unknown>)) {
      if (!/^\d{4}$/.test(year) || !days || typeof days !== "object") continue;
      out[year] = {};
      for (const [day, mark] of Object.entries(days as Record<string, unknown>)) {
        const d = Number(day);
        if (Number.isInteger(d) && d >= 1 && d <= 30 && (mark === "fasted" || mark === "missed")) out[year][day] = mark;
      }
    }
    return out;
  } catch {
    return {};
  }
}

/** The Ramadan this tracker is for: this year's if it has not passed, otherwise next year's. */
function ramadanYear(): number {
  const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
    month: "numeric",
    year: "numeric",
  }).formatToParts(new Date());
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const year = Number(parts.find((p) => p.type === "year")?.value);
  return month > 9 ? year + 1 : year;
}

const noop = () => () => {};

export function RamadanTracker() {
  const khatamRaw = useSyncExternalStore(subscribe, () => readKey(KHATAM_KEY), () => null);
  const rozaRaw = useSyncExternalStore(subscribe, () => readKey(ROZA_KEY), () => null);
  const year = useSyncExternalStore(noop, ramadanYear, () => null);
  const [confirmNew, setConfirmNew] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  if (khatamRaw === null || rozaRaw === null || year === null) {
    return <div className="neu-inset h-96 motion-safe:animate-pulse" aria-hidden />;
  }

  const khatam = parseKhatam(khatamRaw);
  const roza = parseRoza(rozaRaw);
  const days = roza[String(year)] ?? {};
  const read = new Set(khatam.juz);
  const fasted = Object.values(days).filter((m) => m === "fasted").length;
  const missed = Object.values(days).filter((m) => m === "missed").length;
  const pct = Math.round((read.size / 30) * 100);

  function save(key: string, value: unknown) {
    setSaveFailed(!writeKey(key, value));
  }

  // Each tap reads the latest saved value, so quick taps in a row are never lost.
  function toggleJuz(n: number) {
    const latest = parseKhatam(readKey(KHATAM_KEY));
    const next = new Set(latest.juz);
    if (next.has(n)) next.delete(n);
    else next.add(n);
    save(KHATAM_KEY, { ...latest, juz: [...next].sort((a, b) => a - b) });
  }

  function finishKhatam() {
    save(KHATAM_KEY, { juz: [], completed: khatam.completed + (read.size === 30 ? 1 : 0) });
    setConfirmNew(false);
  }

  /** Tapping a day cycles: not marked → fasted → missed → not marked. */
  function cycleDay(day: number) {
    const latest = parseRoza(readKey(ROZA_KEY));
    const nextDays = { ...(latest[String(year)] ?? {}) };
    const current = nextDays[String(day)];
    if (!current) nextDays[String(day)] = "fasted";
    else if (current === "fasted") nextDays[String(day)] = "missed";
    else delete nextDays[String(day)];
    save(ROZA_KEY, { ...latest, [String(year)]: nextDays });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Khatam */}
      <section aria-labelledby="khatam-title" className="neu-raised p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="khatam-title" className="text-lg font-semibold">
              <span data-tr-lang="ur" lang="ur" className="urdu-text">
                ختمِ قرآن
              </span>
              <span data-tr-lang="en">Khatam of the Quran</span>
            </h2>
            <p className="mt-1 text-sm text-muted">
              {read.size} of 30 juz read · {khatam.completed} full khatam{khatam.completed === 1 ? "" : "s"}
            </p>
          </div>
          <span className="font-display-tight text-3xl font-semibold text-accent">{pct}%</span>
        </div>
        <div
          className="neu-inset mt-4 h-3 overflow-hidden rounded-full"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={30}
          aria-valuenow={read.size}
          aria-label="Juz read"
        >
          <div className="metal-gold h-full rounded-full transition-[width] duration-300" style={{ width: `${pct}%` }} />
        </div>

        <ol className="mt-5 grid grid-cols-5 gap-2 sm:grid-cols-6">
          {Array.from({ length: 30 }, (_, i) => i + 1).map((n) => {
            const done = read.has(n);
            return (
              <li key={n}>
                <button
                  type="button"
                  onClick={() => toggleJuz(n)}
                  aria-pressed={done}
                  aria-label={`Juz ${n}: ${done ? "read" : "not read yet"}`}
                  className={cn(
                    "grid aspect-square w-full cursor-pointer place-items-center rounded-xl text-sm font-semibold",
                    done ? "metal-gold" : "neu-raised-sm neu-press text-muted",
                  )}
                >
                  {done ? <CheckIcon size={16} weight="bold" aria-hidden /> : n}
                </button>
              </li>
            );
          })}
        </ol>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          {confirmNew ? (
            <>
              <span className="text-sm text-muted">
                {read.size === 30 ? "Count this khatam and start a new one?" : "Clear all juz and start again?"}
              </span>
              <button
                type="button"
                onClick={finishKhatam}
                className="metal-gold min-h-11 cursor-pointer rounded-full px-4 text-sm font-semibold"
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => setConfirmNew(false)}
                className="min-h-11 cursor-pointer rounded-full px-4 text-sm font-semibold text-muted"
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmNew(true)}
              disabled={read.size === 0}
              className={cn(
                "min-h-11 cursor-pointer rounded-full px-5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50",
                read.size === 30 ? "metal-gold" : "neu-raised-sm neu-press text-muted",
              )}
            >
              {read.size === 30 ? "Khatam complete! Start a new one" : "Start again"}
            </button>
          )}
        </div>
      </section>

      {/* Fasts */}
      <section aria-labelledby="roza-title" className="neu-raised p-6">
        <h2 id="roza-title" className="text-lg font-semibold">
          <span data-tr-lang="ur" lang="ur" className="urdu-text">
            رمضان {year} کے روزے
          </span>
          <span data-tr-lang="en">Fasts of Ramadan {year} AH</span>
        </h2>
        <p className="mt-1 text-sm text-muted">
          {fasted} fasted · {missed} to make up (qaza). Tap a day: fasted, then missed, then clear.
        </p>

        <ol className="mt-5 grid grid-cols-6 gap-2">
          {Array.from({ length: 30 }, (_, i) => i + 1).map((day) => {
            const mark = days[String(day)];
            return (
              <li key={day}>
                <button
                  type="button"
                  onClick={() => cycleDay(day)}
                  aria-label={`Day ${day}: ${mark === "fasted" ? "fasted" : mark === "missed" ? "missed, to make up" : "not marked"}`}
                  className={cn(
                    "flex aspect-square w-full cursor-pointer flex-col items-center justify-center rounded-xl text-xs font-semibold",
                    mark === "fasted" && "metal-gold",
                    mark === "missed" && "neu-inset text-danger",
                    !mark && "neu-raised-sm neu-press text-muted",
                  )}
                >
                  <span>{day}</span>
                  {mark === "fasted" && <CheckIcon size={12} weight="bold" aria-hidden />}
                  {mark === "missed" && <XIcon size={12} weight="bold" aria-hidden />}
                </button>
              </li>
            );
          })}
        </ol>
        <p className="mt-4 text-xs text-muted">
          Ramadan has 29 or 30 days depending on the moon. Saved on this device only.
        </p>
      </section>

      {saveFailed && (
        <p role="alert" className="text-sm text-muted lg:col-span-2">
          This browser could not save your progress (private mode?).
        </p>
      )}
    </div>
  );
}
