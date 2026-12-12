"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { CheckCircleIcon, CheckIcon, SparkleIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { nightOn, readTaraweehStart, subscribeTaraweehStart } from "@/lib/ramadan";
import { parseCompletedJuz, readKhatamRaw, subscribeKhatam, toggleCompletedJuz } from "@/lib/tonight-progress";

function useCompletedNights(): number[] | null {
  const raw = useSyncExternalStore(subscribeKhatam, readKhatamRaw, () => null);
  return raw === null ? null : parseCompletedJuz(raw).juz;
}

function readActiveNight(): number | null {
  const start = readTaraweehStart();
  return start ? nightOn(start) : null;
}

/** Toggle button to mark tonight's juz/night complete, synced with `/tracker`. */
export function MarkNightDoneButton({ night }: { night: number }) {
  const completed = useCompletedNights();
  const done = completed?.includes(night) ?? false;

  return (
    <button
      type="button"
      disabled={completed === null}
      aria-pressed={done}
      onClick={() => toggleCompletedJuz(night)}
      className={cn(
        "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold transition disabled:opacity-60",
        done ? "metal-gold" : "neu-raised-sm neu-press text-text",
      )}
    >
      <CheckCircleIcon size={18} weight={done ? "fill" : "regular"} className={done ? "" : "text-accent"} aria-hidden />
      <span data-tr-lang="en">{done ? `Night ${night} completed` : `Mark night ${night} done`}</span>
      <span data-tr-lang="ur" lang="ur" className="urdu-text text-base">
        {done ? `رات ${night} مکمل` : `آج کا پارہ مکمل کریں`}
      </span>
    </button>
  );
}

/** Calm, guilt-free catch-up card for earlier nights not yet marked complete. */
export function CatchUpCard({ night }: { night: number }) {
  const completed = useCompletedNights();
  const activeNight = useSyncExternalStore(subscribeTaraweehStart, readActiveNight, () => null);
  const [showAll, setShowAll] = useState(false);

  if (completed === null) return null;

  const referenceNight = activeNight ?? night;
  const earlier = Array.from({ length: Math.max(0, referenceNight - 1) }, (_, i) => i + 1).filter(
    (n) => !completed.includes(n),
  );
  if (earlier.length === 0) return null;

  const visible = showAll ? earlier : earlier.slice(0, 8);

  return (
    <section aria-labelledby="catchup-title" className="neu-raised mb-6 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="catchup-title" className="flex items-center gap-2 text-lg font-semibold">
            <SparkleIcon size={18} weight="fill" className="text-accent" aria-hidden />
            <span data-tr-lang="en">Welcome back — catch up whenever you&apos;re ready</span>
            <span data-tr-lang="ur" lang="ur" dir="rtl" className="urdu-text text-xl">
              خوش آمدید — جب سہولت ہو پچھلے پارے دیکھ لیں
            </span>
          </h2>
          <p className="mt-1 text-sm text-muted">
            Open any earlier night for a 2-minute look at its opening ayat and words, or tick the nights you have already
            prayed.
          </p>
        </div>
        {earlier.length > 8 && (
          <button
            type="button"
            onClick={() => setShowAll((s) => !s)}
            className="neu-raised-sm neu-press min-h-11 cursor-pointer rounded-full px-3.5 text-xs font-semibold text-accent"
          >
            {showAll ? "Show fewer" : `Show all (${earlier.length})`}
          </button>
        )}
      </div>

      <ul className="mt-4 flex flex-wrap gap-2">
        {visible.map((n) => (
          <li key={n} className="neu-inset inline-flex items-center gap-1 rounded-full p-1 ps-3.5">
            <Link
              href={`/tonight/${n}`}
              className="inline-flex min-h-9 items-center text-xs font-semibold hover:text-accent"
            >
              Night {n} · Juz {n}
            </Link>
            <button
              type="button"
              onClick={() => toggleCompletedJuz(n)}
              aria-label={`Mark night ${n} complete`}
              title={`Mark night ${n} complete`}
              className="neu-raised-sm neu-press grid h-9 w-9 cursor-pointer place-items-center rounded-full text-muted hover:text-accent"
            >
              <CheckIcon size={14} weight="bold" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
