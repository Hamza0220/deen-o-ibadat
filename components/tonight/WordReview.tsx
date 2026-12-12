"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { ArrowCounterClockwiseIcon, CheckCircleIcon, CheckIcon, SpeakerHighIcon } from "@phosphor-icons/react";
import type { JuzWord } from "@/lib/quran/juz-words";
import { adultKey, subscribeProfiles } from "@/lib/profiles";
import { cn } from "@/lib/cn";

/**
 * Flashcards for tonight's most frequent words, with gentle spaced repetition kept on this device
 * (dio:v1:words, shared by every night so a word learnt once stays learnt). "I knew it" moves a word further
 * away (1, 3, 7, then 21 days); "Again" brings it back later in this sitting. No streaks, no scores.
 */

const KEY = "dio:v1:words";
const CHANGE_EVENT = "dio-words-change";
const DAY = 86_400_000;
/** Days until the next review, by how many times in a row the word was known */
const GAPS = [1, 3, 7, 21];

type Entry = { box: number; due: number };
type Progress = Record<string, Entry>;

let cached: { raw: string | null; value: Progress } = { raw: null, value: {} };

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(adultKey(KEY));
  } catch {
    return null;
  }
}

function parse(raw: string | null): Progress {
  if (raw === cached.raw) return cached.value;
  let value: Progress = {};
  try {
    const data: unknown = raw ? JSON.parse(raw) : {};
    if (data && typeof data === "object") {
      for (const [id, e] of Object.entries(data as Record<string, Partial<Entry>>)) {
        if (typeof e?.box === "number" && typeof e?.due === "number") value[id] = { box: e.box, due: e.due };
      }
    }
  } catch {
    value = {};
  }
  cached = { raw, value };
  return value;
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => event.key?.startsWith(KEY) && onChange();
  const offProfiles = subscribeProfiles(onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    offProfiles();
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** `undefined` on the server and during hydration: the device's progress is not known yet. */
const serverRaw = () => undefined;

function save(progress: Progress) {
  try {
    window.localStorage.setItem(adultKey(KEY), JSON.stringify(progress));
  } catch {
    // Storage blocked: progress lasts while the page is open only.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

const isKnown = (entry: Entry | undefined, now: number) => entry !== undefined && entry.box > 0 && entry.due > now;

/* ---------------------------------------------------------------------------------------------------------- */

export function WordReview({ words }: { words: JuzWord[] }) {
  const raw = useSyncExternalStore(subscribe, readRaw, serverRaw);
  const ready = raw !== undefined;
  const progress = ready ? parse(raw) : {};

  // When this sitting began: words answered "Again" after it come last; refreshed after every answer.
  const [sessionStart] = useState(() => Date.now());
  const [now, setNow] = useState(sessionStart);
  const [practiseAll, setPractiseAll] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const player = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);

  const order = new Map(words.map((w, i) => [w.id, i]));
  const rank = (w: JuzWord) => {
    const e = progress[w.id];
    if (!e) return 1; // new
    return e.due <= sessionStart ? 0 : 2; // due from an earlier day first, "Again" from this sitting last
  };
  const queue = words
    .filter((w) => practiseAll || !isKnown(progress[w.id], now))
    .sort(
      (a, b) =>
        rank(a) - rank(b) ||
        (progress[a.id]?.due ?? 0) - (progress[b.id]?.due ?? 0) ||
        (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0),
    );
  const current = queue[0];
  const knownCount = words.filter((w) => isKnown(progress[w.id], now)).length;

  function play(word: JuzWord) {
    if (!word.audio) return;
    if (!player.current) {
      player.current = new Audio();
      player.current.addEventListener("ended", () => setPlaying(null));
    }
    player.current.src = word.audio;
    setPlaying(word.id);
    player.current.play().catch(() => setPlaying(null));
  }

  function answer(word: JuzWord, knew: boolean) {
    const at = Date.now();
    const before = progress[word.id];
    const box = knew ? Math.min((before?.box ?? 0) + 1, GAPS.length) : 0;
    const due = knew ? at + GAPS[box - 1] * DAY : at;
    save({ ...progress, [word.id]: { box, due } });
    setNow(at);
    setRevealed(false);
    if (practiseAll && queue.length <= 1) setPractiseAll(false);
  }

  return (
    <div className="grid gap-6">
      {/* Flashcard */}
      <section aria-labelledby="review-title" className="neu-raised grain bg-raised p-5 sm:p-8">
        <div className="relative z-[2]">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="review-title" className="font-display-tight text-2xl font-semibold sm:text-3xl">
                Review
              </h2>
              <p className="mt-1 text-sm text-muted" aria-live="polite">
                {ready ? `${knownCount} of ${words.length} known · ${queue.length} to review now` : "Getting your words ready"}
              </p>
            </div>
            <div
              role="progressbar"
              aria-label="Words known"
              aria-valuemin={0}
              aria-valuemax={words.length}
              aria-valuenow={knownCount}
              className="neu-inset h-2.5 w-40 overflow-hidden rounded-full"
            >
              <div
                className="metal-gold h-full rounded-full transition-[width] duration-500"
                style={{ width: `${(knownCount / words.length) * 100}%` }}
              />
            </div>
          </div>

          {!ready ? (
            <div className="neu-inset mt-6 h-72 animate-pulse rounded-[1.5rem]" />
          ) : current ? (
            <div
              key={current.id}
              className="neu-inset mt-6 flex min-h-72 flex-col items-center justify-center gap-4 rounded-[1.5rem] p-6 text-center"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">Heard {current.count} times tonight</p>
              <p lang="ar" dir="rtl" translate="no" className="quran-text text-6xl leading-[1.7] sm:text-7xl">
                {current.text}
              </p>
              {current.audio && (
                <button
                  type="button"
                  onClick={() => play(current)}
                  aria-label="Hear the word"
                  className={cn(
                    "neu-raised-sm neu-press inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold",
                    playing === current.id ? "text-accent" : "text-muted",
                  )}
                >
                  <SpeakerHighIcon size={18} weight={playing === current.id ? "fill" : "duotone"} aria-hidden />
                  Hear it
                </button>
              )}

              {revealed ? (
                <div className="w-full max-w-md" aria-live="polite">
                  {/* Meaning in the translation language chosen (اردو or English); the other one is hidden */}
                  <p data-tr-lang="ur" lang="ur" dir="rtl" className="urdu-text text-2xl leading-[2]">
                    {current.ur}
                  </p>
                  <p data-tr-lang="en" className="text-lg font-semibold">
                    {current.en}
                  </p>
                  {current.transliteration && <p className="mt-1 text-sm italic text-muted">{current.transliteration}</p>}
                  <p className="mt-2 text-xs text-muted">First tonight at Quran {current.firstKey}</p>
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => answer(current, false)}
                      className="neu-raised-sm neu-press inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full px-3 text-sm font-semibold"
                    >
                      <ArrowCounterClockwiseIcon size={18} aria-hidden /> Again
                    </button>
                    <button
                      type="button"
                      onClick={() => answer(current, true)}
                      className="metal-gold inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full px-3 text-sm font-semibold"
                    >
                      <CheckIcon size={18} weight="bold" aria-hidden /> I knew it
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="metal-gold inline-flex min-h-12 items-center justify-center rounded-full px-8 text-sm font-semibold"
                >
                  Show the meaning
                </button>
              )}
            </div>
          ) : (
            <div className="neu-inset mt-6 flex min-h-72 flex-col items-center justify-center gap-3 rounded-[1.5rem] p-6 text-center">
              <CheckCircleIcon size={44} weight="duotone" className="text-accent" aria-hidden />
              <p className="font-display-tight text-2xl font-semibold">All reviewed for now</p>
              <p className="max-w-sm text-sm text-muted">
                Each word comes back after a few days, just before you might forget it. Listen for them tonight.
              </p>
              <button
                type="button"
                onClick={() => setPractiseAll(true)}
                className="neu-raised-sm neu-press mt-2 inline-flex min-h-11 items-center rounded-full px-5 text-sm font-semibold"
              >
                Practise all {words.length} again
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Every word, for reading through or listening */}
      <section aria-labelledby="list-title">
        <h2 id="list-title" className="mb-3 text-xl font-semibold">
          All {words.length} words
        </h2>
        <ol className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
          {words.map((w) => {
            const known = ready && isKnown(progress[w.id], now);
            return (
              <li key={w.id} className="neu-raised-sm flex items-center gap-3 rounded-2xl p-3.5">
                <button
                  type="button"
                  onClick={() => play(w)}
                  disabled={!w.audio}
                  aria-label={`Hear ${w.en || "this word"}`}
                  className={cn(
                    "neu-inset grid size-11 shrink-0 place-items-center rounded-full disabled:opacity-40",
                    playing === w.id ? "text-accent" : "text-muted",
                  )}
                >
                  <SpeakerHighIcon size={18} weight={playing === w.id ? "fill" : "light"} aria-hidden />
                </button>
                <div className="min-w-0 flex-1">
                  <p data-tr-lang="en" className="truncate text-sm font-semibold">
                    {w.en}
                  </p>
                  <p data-tr-lang="ur" lang="ur" dir="rtl" className="urdu-text truncate text-right text-base leading-[1.9]">
                    {w.ur}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p lang="ar" dir="rtl" translate="no" className="quran-text text-2xl leading-[1.6]">
                    {w.text}
                  </p>
                  <p className="flex items-center justify-end gap-1 text-[11px] font-semibold text-muted">
                    {known && <CheckCircleIcon size={13} weight="fill" className="text-accent" aria-label="Known" />}×{w.count}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
