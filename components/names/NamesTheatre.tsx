"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeftIcon, ArrowRightIcon, SpeakerHighIcon } from "@phosphor-icons/react";
import { Stars } from "@/components/kids/Scenery";
import { cn } from "@/lib/cn";
import type { AllahName } from "@/lib/names";
import { NAMES_VOICE, nameVoiceUrl } from "@/lib/names-voice";

/**
 * The 99 names, one at a time, large in the middle, with the names still to come rising below it. The reader moves
 * with the arrows or taps any name to go to it. (All 99 recited are heard in eAlim's recording above, NamesVideo;
 * with a recorded voice per name in lib/names-voice.ts, a button would play the name shown.)
 */

/** How many names to come are shown under the current one */
const UPCOMING = 4;

const ROUND_BUTTON =
  "grid size-12 place-items-center rounded-full bg-white/10 transition hover:bg-white/20 active:scale-90 focus-visible:outline-2 focus-visible:outline-[#f5c451]";

export function NamesTheatre({ names }: { names: AllahName[] }) {
  const [index, setIndex] = useState(0);
  const audio = useRef<HTMLAudioElement | null>(null);
  const hasVoice = NAMES_VOICE !== null;
  const total = names.length;
  const current = names[index];

  const go = (i: number) => setIndex(((i % total) + total) % total);

  // Leaving the page stops any sound
  useEffect(() => () => audio.current?.pause(), []);

  function hear() {
    if (!hasVoice) return;
    const el = (audio.current ??= new Audio());
    el.onended = null;
    el.src = nameVoiceUrl(current.n);
    el.play().catch(() => {});
  }

  const upcoming = Array.from({ length: UPCOMING }, (_, k) => names[(index + 1 + k) % total]);

  return (
    <div className="grid gap-6">
      <section
        aria-label="The names of Allah, one by one"
        className="relative isolate overflow-hidden rounded-[2rem] bg-[linear-gradient(170deg,#0b1026_0%,#1b1d52_45%,#3d2f72_100%)] px-4 pb-6 pt-8 text-[#fff8e6] shadow-[0_30px_70px_-30px_rgba(11,16,38,0.9)] sm:px-8 sm:pb-8 sm:pt-12"
      >
        <Stars className="pointer-events-none absolute inset-0 -z-10 opacity-80" count={40} />
        {/* A star of eight points turning slowly behind the name, and a breathing glow */}
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-[14rem] -z-10 -translate-x-1/2 -translate-y-1/2 sm:top-[17rem]"
        >
          <div className="name-glow size-[26rem] rounded-full bg-[radial-gradient(closest-side,rgba(245,196,81,0.35),transparent)] sm:size-[34rem]" />
          <svg viewBox="0 0 200 200" className="name-star absolute inset-0 m-auto size-[22rem] opacity-25 sm:size-[30rem]">
            <g fill="none" stroke="#f5c451" strokeWidth="0.6">
              <rect x="30" y="30" width="140" height="140" />
              <rect x="30" y="30" width="140" height="140" transform="rotate(45 100 100)" />
              <circle cx="100" cy="100" r="70" />
            </g>
          </svg>
          <svg viewBox="0 0 200 200" className="name-star-slow absolute inset-0 m-auto size-[17rem] opacity-30 sm:size-[24rem]">
            <g fill="none" stroke="#fff3c4" strokeWidth="0.5">
              <rect x="40" y="40" width="120" height="120" />
              <rect x="40" y="40" width="120" height="120" transform="rotate(45 100 100)" />
            </g>
          </svg>
        </div>

        <p className="text-center text-xs font-semibold uppercase tracking-[0.3em] text-[#f5c451]">
          <span className="tabular-nums">{current.n}</span> / {total}
        </p>

        {/* The name: remounts on every change so it arrives out of the light again */}
        <div key={current.n} className="name-in mt-3 flex min-h-64 flex-col items-center justify-center text-center sm:min-h-80">
          <p
            lang="ar"
            dir="rtl"
            translate="no"
            className="quran-text name-gold py-4 text-[clamp(4.5rem,22vw,9.5rem)] leading-[1.5]"
          >
            {current.ar}
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-wide sm:text-3xl">{current.translit}</p>
          <p className="mt-2 max-w-xl text-lg text-white/85 sm:text-xl">
            {current.ur && (
              <span data-tr-lang="ur" lang="ur" className="urdu-text text-2xl sm:text-3xl">
                {current.ur}
              </span>
            )}
            <span data-tr-lang="en">{current.en}</span>
            {/* A name with no Urdu meaning in the source shows the English one for Urdu readers too */}
            {!current.ur && (
              <span data-tr-lang="ur" className="text-lg">
                {current.en}
              </span>
            )}
          </p>
        </div>

        {/* Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={() => go(index - 1)} aria-label="Previous name" className={ROUND_BUTTON}>
            <ArrowLeftIcon size={22} aria-hidden />
          </button>
          <button type="button" onClick={() => go(index + 1)} aria-label="Next name" className={ROUND_BUTTON}>
            <ArrowRightIcon size={22} aria-hidden />
          </button>
          {hasVoice && (
            <button type="button" onClick={hear} aria-label="Hear this name" className={ROUND_BUTTON}>
              <SpeakerHighIcon size={22} aria-hidden />
            </button>
          )}
        </div>

        {/* The names still to come, rising below and fading with distance */}
        <div className="mx-auto mt-8 max-w-xl">
          <p className="mb-2 text-center text-[0.7rem] font-semibold uppercase tracking-[0.25em] text-white/60">
            Up next{" "}
            <span lang="ur" className="urdu-text text-sm normal-case tracking-normal">
              آگے
            </span>
          </p>
          <ol className="grid gap-2">
            {upcoming.map((name, k) => (
              <li
                key={name.n}
                className="name-rise"
                style={{ ["--rise-opacity" as string]: String(0.9 - k * 0.18), animationDelay: `${k * 90}ms` }}
              >
                <button
                  type="button"
                  onClick={() => go(name.n - 1)}
                  className="flex w-full items-center gap-3 rounded-2xl bg-white/10 px-4 py-2.5 text-left transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-[#f5c451]"
                >
                  <span className="w-7 shrink-0 text-xs font-semibold tabular-nums text-[#f5c451]">{name.n}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{name.translit}</span>
                  <span lang="ar" dir="rtl" translate="no" className="quran-text shrink-0 text-2xl leading-none text-[#ffe08a]">
                    {name.ar}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {!hasVoice && (
        <p className="text-sm leading-6 text-muted">
          Use the arrows or tap a name to read it. To hear all 99 recited, play eAlim&apos;s recording above; no
          computer voice is ever used.
        </p>
      )}

      {/* All 99, to jump to any */}
      <section aria-label="All 99 names">
        <h2 className="font-display-tight mb-3 text-2xl font-semibold">
          All 99{" "}
          <span lang="ur" className="urdu-text text-xl font-normal text-muted">
            سب نام
          </span>
        </h2>
        <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-8">
          {names.map((name, i) => (
            <li key={name.n}>
              <button
                type="button"
                onClick={() => {
                  go(i);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                aria-current={i === index ? "true" : undefined}
                aria-label={`${name.n}. ${name.translit}`}
                className={cn(
                  "relative grid h-20 w-full place-items-center rounded-2xl px-1 transition active:scale-95",
                  i === index ? "metal-gold text-[#1c1917]" : "neu-raised-sm neu-press",
                )}
              >
                <span className="absolute left-2 top-1 text-[0.65rem] font-semibold tabular-nums opacity-60">{name.n}</span>
                <span lang="ar" dir="rtl" translate="no" className="quran-text text-xl leading-none">
                  {name.ar}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
