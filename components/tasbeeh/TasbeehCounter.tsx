"use client";

import { useState, useSyncExternalStore } from "react";
import { ArrowCounterClockwiseIcon, CheckCircleIcon } from "@phosphor-icons/react";
import { adultKey, subscribeProfiles } from "@/lib/profiles";
import { cn } from "@/lib/cn";

/**
 * Tasbeeh counter. Tap anywhere on the big bead to count; it vibrates gently
 * on every tap and firmly when the target is reached. Counts are kept on this
 * device only. The dhikr names are labels only (no full text is shown here).
 */

const KEY = "dio:v1:tasbeeh";
const EVENT = "dio-tasbeeh-change";

const DHIKR = [
  { id: "subhanallah", en: "SubhanAllah", ur: "سبحان اللہ" },
  { id: "alhamdulillah", en: "Alhamdulillah", ur: "الحمد للہ" },
  { id: "allahuakbar", en: "Allahu Akbar", ur: "اللہ اکبر" },
  { id: "lailaha", en: "La ilaha illallah", ur: "لا الہ الا اللہ" },
  { id: "astaghfirullah", en: "Astaghfirullah", ur: "استغفر اللہ" },
  { id: "durood", en: "Durood", ur: "درود شریف" },
  { id: "free", en: "Free count", ur: "عام گنتی" },
] as const;
type DhikrId = (typeof DHIKR)[number]["id"];

const TARGETS = [33, 99, 100, 0] as const; // 0 = no target

type State = { selected: DhikrId; target: number; counts: Partial<Record<DhikrId, number>> };
const INITIAL: State = { selected: "subhanallah", target: 33, counts: {} };

function readRaw(): string {
  try {
    return window.localStorage.getItem(adultKey(KEY)) ?? "";
  } catch {
    return "";
  }
}

function parse(raw: string): State {
  try {
    const v = JSON.parse(raw) as Partial<State>;
    const selected = DHIKR.some((d) => d.id === v.selected) ? (v.selected as DhikrId) : INITIAL.selected;
    const target = TARGETS.includes(v.target as (typeof TARGETS)[number]) ? (v.target as number) : INITIAL.target;
    const counts: State["counts"] = {};
    for (const d of DHIKR) {
      const n = v.counts?.[d.id];
      if (typeof n === "number" && Number.isInteger(n) && n >= 0) counts[d.id] = Math.min(n, 1_000_000);
    }
    return { selected, target, counts };
  } catch {
    return INITIAL;
  }
}

function save(state: State): boolean {
  try {
    window.localStorage.setItem(adultKey(KEY), JSON.stringify(state));
    window.dispatchEvent(new Event(EVENT));
    return true;
  } catch {
    return false;
  }
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => e.key?.startsWith(KEY) && onChange();
  const offProfiles = subscribeProfiles(onChange);
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    offProfiles();
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function buzz(pattern: number | number[]) {
  if ("vibrate" in navigator) navigator.vibrate(pattern);
}

export function TasbeehCounter() {
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  // Before the page runs in the browser, show zero (counts are device-only).
  const state = raw === null ? INITIAL : parse(raw);
  const dhikr = DHIKR.find((d) => d.id === state.selected) ?? DHIKR[0];
  const count = state.counts[state.selected] ?? 0;
  const { target } = state;
  const round = target > 0 ? Math.floor(count / target) : 0;
  const inRound = target > 0 ? count % target : count;
  const reached = target > 0 && count > 0 && inRound === 0;
  const progress = target > 0 ? (reached ? 1 : inRound / target) : 0;

  function update(next: State) {
    setSaveFailed(!save(next));
  }

  // Reads the latest saved count, so very fast taps are never lost.
  function tap() {
    const latest = parse(readRaw());
    const next = (latest.counts[latest.selected] ?? 0) + 1;
    update({ ...latest, counts: { ...latest.counts, [latest.selected]: next } });
    buzz(target > 0 && next % target === 0 ? [60, 60, 120] : 12);
  }

  function reset() {
    update({ ...state, counts: { ...state.counts, [state.selected]: 0 } });
    setConfirmReset(false);
  }

  const R = 46;
  const C = 2 * Math.PI * R;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section aria-label="Counter" className="neu-raised grain grid place-items-center p-6 sm:p-10 lg:col-span-2">
        <div className="relative z-[2] flex w-full max-w-sm flex-col items-center">
          <p className="text-center text-2xl font-semibold">
            <span data-tr-lang="ur" lang="ur" className="urdu-text">
              {dhikr.ur}
            </span>
            <span data-tr-lang="en">{dhikr.en}</span>
          </p>

          <button
            type="button"
            onClick={tap}
            className="relative mt-6 aspect-square w-full max-w-72 cursor-pointer touch-manipulation select-none rounded-full outline-offset-8 active:scale-[0.98] motion-safe:transition-transform"
            aria-label={`Count ${dhikr.en}. Now ${count}${target ? `, target ${target}` : ""}`}
          >
            <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
              <circle cx="50" cy="50" r={R} fill="none" stroke="var(--border)" strokeWidth="3" />
              {target > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r={R}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={C}
                  strokeDashoffset={C * (1 - progress)}
                  className="motion-safe:transition-[stroke-dashoffset] motion-safe:duration-200"
                />
              )}
            </svg>
            <span className="metal-gold absolute inset-[9%] grid place-items-center rounded-full">
              <span className="flex flex-col items-center">
                <span className="font-display-tight text-7xl font-semibold tabular-nums" aria-hidden>
                  {target > 0 ? (reached ? target : inRound) : count}
                </span>
                {target > 0 && (
                  <span className="text-sm font-semibold opacity-80" aria-hidden>
                    of {target}
                  </span>
                )}
              </span>
            </span>
          </button>

          <p className="mt-5 min-h-6 text-center text-sm text-muted" aria-live="polite">
            {reached ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-accent">
                <CheckCircleIcon size={16} weight="fill" aria-hidden /> {target} done
                {round > 1 ? ` · round ${round}` : ""}. Keep going or change the dhikr.
              </span>
            ) : (
              <>Total {count.toLocaleString("en-US")}. Tap the circle to count.</>
            )}
          </p>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            {confirmReset ? (
              <>
                <span className="text-sm text-muted">Reset {dhikr.en} to 0?</span>
                <button
                  type="button"
                  onClick={reset}
                  className="neu-raised-sm neu-press min-h-11 cursor-pointer rounded-full px-4 text-sm font-semibold text-danger"
                >
                  Yes, reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-11 cursor-pointer rounded-full px-4 text-sm font-semibold text-muted"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                disabled={count === 0}
                className="neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold text-muted disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ArrowCounterClockwiseIcon size={16} aria-hidden /> Reset
              </button>
            )}
          </div>
          {saveFailed && (
            <p role="alert" className="mt-2 text-sm text-muted">
              This browser could not save the count (private mode?).
            </p>
          )}
        </div>
      </section>

      <section aria-labelledby="dhikr-title" className="neu-raised content-start p-6">
        <h2 id="dhikr-title" className="font-semibold">
          Dhikr
        </h2>
        <div role="radiogroup" aria-labelledby="dhikr-title" className="mt-3 grid gap-2">
          {DHIKR.map((d) => {
            const active = d.id === state.selected;
            return (
              <button
                key={d.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => update({ ...state, selected: d.id })}
                className={cn(
                  "flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl px-4 text-start",
                  active ? "neu-raised-sm text-accent" : "neu-inset text-text",
                )}
              >
                <span className="font-semibold">
                  <span data-tr-lang="ur" lang="ur" className="urdu-text">
                    {d.ur}
                  </span>
                  <span data-tr-lang="en">{d.en}</span>
                </span>
                <span className="text-sm tabular-nums text-muted">{state.counts[d.id] ?? 0}</span>
              </button>
            );
          })}
        </div>

        <p className="mt-6 text-sm font-semibold" id="target-title">
          Target
        </p>
        <div role="radiogroup" aria-labelledby="target-title" className="neu-inset mt-2 grid grid-cols-4 gap-1 p-1">
          {TARGETS.map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={target === t}
              onClick={() => update({ ...state, target: t })}
              className={cn(
                "min-h-11 cursor-pointer rounded-[0.65rem] text-sm font-semibold",
                target === t ? "neu-raised-sm text-accent" : "text-muted hover:text-text",
              )}
            >
              {t === 0 ? "None" : t}
            </button>
          ))}
        </div>
        <p className="mt-4 text-xs text-muted">Counts are saved on this device only.</p>
      </section>
    </div>
  );
}
