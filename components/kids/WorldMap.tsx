"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { CheckIcon, DoorOpenIcon, HouseIcon } from "@phosphor-icons/react";
import { ISLANDS, type Island } from "@/lib/kids/islands";
import type { KidsProgress } from "@/lib/kids/progress";
import { Landmark } from "./Landmark";
import { DawnValley, Stars } from "./Scenery";

/**
 * The Noor World map (kids-world-plan.md §2.2): twelve islands on a glowing path, in journey order. Finished
 * islands glow and the darkness over the valley thins as the child collects noor. Every island is a large
 * labelled link, so the map works with taps, a keyboard and screen readers.
 */

/** Height of one step of the journey, in px */
const ROW = 200;
/** Horizontal position of each island (%), repeating: a gentle zig-zag down the valley */
const ZIGZAG = [50, 76, 50, 24];

const xOf = (i: number) => ZIGZAG[i % ZIGZAG.length];
const yOf = (i: number) => i * ROW + ROW / 2;

export function WorldMap({ progress, onReplay }: { progress: KidsProgress; onReplay: () => void }) {
  const done = new Set(progress.done);
  const total = ISLANDS.length;
  const lit = ISLANDS.filter((island) => done.has(island.id)).length;
  const nextIndex = ISLANDS.findIndex((island) => island.ready && !done.has(island.id));
  const height = ISLANDS.length * ROW;

  return (
    <div className="relative isolate flex min-h-svh flex-1 flex-col">
      {/* Sky, valley and the darkness that lifts as noor is collected */}
      <DawnValley className="fixed inset-0 -z-20" />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 bg-[#0b1026] transition-opacity duration-1000"
        style={{ opacity: 0.55 * (1 - lit / total) }}
      />
      <Stars className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[45vh]" count={40} />

      <header className="sticky top-0 z-20 px-3 pt-3">
        <div className="liquid-glass mx-auto flex max-w-3xl items-center gap-3 px-3 py-2 sm:px-4">
          <NoorMeter lit={lit} total={total} />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate font-display-tight text-xl font-semibold text-[#fff8e6] sm:text-2xl">Noor World</p>
            <p lang="ur" dir="rtl" className="urdu-text text-left text-sm leading-[1.9] text-[#f5c451]">
              نور کی دنیا
            </p>
          </div>
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex min-h-12 items-center gap-2 rounded-full px-3 text-sm font-semibold text-[#fff8e6] transition-colors hover:bg-white/10"
          >
            <DoorOpenIcon weight="duotone" className="size-6" aria-hidden />
            <span className="sr-only sm:not-sr-only">Open the door again</span>
          </button>
          <Link
            href="/dashboard"
            className="inline-flex min-h-12 items-center gap-2 rounded-full px-3 text-sm font-semibold text-[#fff8e6] transition-colors hover:bg-white/10"
          >
            <HouseIcon weight="duotone" className="size-6" aria-hidden />
            <span className="sr-only sm:not-sr-only">Grown-ups</span>
          </Link>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center px-2 pb-24">
        <div className="kw-rise mt-8 max-w-md px-4 text-center">
          <h1 className="font-display-tight text-4xl font-semibold text-[#fff8e6] sm:text-5xl">Your journey</h1>
          <p lang="ur" dir="rtl" className="urdu-text mt-1 text-2xl text-[#f5c451]">
            آپ کا سفر
          </p>
          <p className="mt-2 text-base text-white/80">Visit each island and collect its noor.</p>
        </div>

        {nextIndex === -1 && (
          <div className="clay kw-rise mt-8 max-w-md px-6 py-5 text-center [--clay:#fff4dc]">
            <p lang="ur" dir="rtl" className="urdu-text text-3xl">
              ماشاءاللہ
            </p>
            <p className="mt-1 font-bold">You lit every open island!</p>
            <p className="text-sm">More islands are on their way.</p>
          </div>
        )}

        <ol className="relative mt-6 w-full max-w-md" style={{ height }} aria-label="Islands of Noor World">
          <JourneyPath done={done} height={height} />
          {ISLANDS.map((island, i) => (
            <li
              key={island.id}
              className="absolute w-40 -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${xOf(i)}%`, top: yOf(i) }}
            >
              <IslandNode island={island} index={i} done={done.has(island.id)} />
              {i === nextIndex && <Siraj side={xOf(i) > 50 ? "left" : "right"} />}
            </li>
          ))}
        </ol>
      </main>
    </div>
  );
}

function IslandNode({ island, index, done }: { island: Island; index: number; done: boolean }) {
  const floatStyle = { animationDelay: `${-index * 0.7}s` } as CSSProperties;
  const art = (
    <span className="relative block">
      <Landmark
        kind={island.landmark}
        hue={island.hue}
        lit={done}
        className="kw-float mx-auto block size-32 drop-shadow-[0_14px_18px_rgba(11,16,38,0.35)] transition-transform duration-300 group-hover:scale-105"
      />
      {done && (
        <span className="clay absolute right-3 top-2 grid size-9 place-items-center rounded-full [--clay:#f5c451]">
          <CheckIcon weight="bold" className="size-5" aria-hidden />
        </span>
      )}
    </span>
  );
  const plate = (
    <span className="clay mt-1 block px-3 py-1.5 text-center [--clay:#fff4dc] [border-radius:18px]">
      <span lang="ur" dir="rtl" className="urdu-text block text-base leading-[2.3]">
        {island.ur}
      </span>
      <span className="block text-xs font-bold leading-tight">{island.en}</span>
    </span>
  );

  if (!island.ready) {
    return (
      <div className="flex flex-col items-center opacity-60 saturate-50" style={floatStyle}>
        <span className="relative">
          {art}
          <span className="absolute inset-x-0 top-1/3 mx-auto w-fit rounded-full bg-[#0b1026]/70 px-3 py-1 text-xs font-bold text-[#fff8e6]">
            Soon · <span lang="ur">جلد</span>
          </span>
        </span>
        {plate}
      </div>
    );
  }

  return (
    <Link
      href={`/kids/${island.id}`}
      aria-label={`${island.en}${done ? ", noor collected" : ""}`}
      className="group flex flex-col items-center rounded-[28px] focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#f5c451]"
      style={floatStyle}
    >
      {art}
      {plate}
    </Link>
  );
}

/** The glowing path between islands. Segments after a finished island are lit gold. */
function JourneyPath({ done, height }: { done: Set<string>; height: number }) {
  const segments = ISLANDS.slice(0, -1).map((island, i) => {
    const [x1, y1, x2, y2] = [xOf(i), yOf(i), xOf(i + 1), yOf(i + 1)];
    const midY = (y1 + y2) / 2;
    return { id: island.id, d: `M${x1} ${y1}C${x1} ${midY} ${x2} ${midY} ${x2} ${y2}`, lit: done.has(island.id) };
  });
  return (
    <svg
      viewBox={`0 0 100 ${height}`}
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden
    >
      {segments.map((s) => (
        <g key={s.id}>
          <path
            d={s.d}
            fill="none"
            stroke={s.lit ? "#f5c451" : "#fff4dc"}
            strokeOpacity={s.lit ? 0.35 : 0.12}
            strokeWidth={s.lit ? 18 : 12}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={s.d}
            fill="none"
            stroke={s.lit ? "#ffe08a" : "#fff4dc"}
            strokeOpacity={s.lit ? 1 : 0.4}
            strokeWidth={s.lit ? 5 : 3}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      ))}
    </svg>
  );
}

/** Noor meter: a brass-rimmed crescent that fills with gold as islands are finished. */
function NoorMeter({ lit, total }: { lit: number; total: number }) {
  const fill = total ? lit / total : 0;
  return (
    <div className="flex items-center gap-2" role="img" aria-label={`Noor collected: ${lit} of ${total} islands`}>
      <svg viewBox="0 0 48 48" className="size-12 drop-shadow-[0_0_10px_rgba(245,196,81,0.45)]" aria-hidden>
        <defs>
          <mask id="noor-meter-crescent">
            <circle cx="24" cy="24" r="17" fill="#fff" />
            <circle cx="31" cy="18" r="14" fill="#000" />
          </mask>
          <linearGradient id="noor-meter-gold" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#c98b2a" />
            <stop offset="1" stopColor="#fff0b5" />
          </linearGradient>
          <linearGradient id="noor-meter-brass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff0b5" />
            <stop offset="0.5" stopColor="#f5c451" />
            <stop offset="1" stopColor="#8a5c16" />
          </linearGradient>
        </defs>
        <circle cx="24" cy="24" r="22" fill="#141a3c" stroke="url(#noor-meter-brass)" strokeWidth="3" />
        <g mask="url(#noor-meter-crescent)">
          <rect width="48" height="48" fill="#2c2f63" />
          <rect
            y={48 - 48 * fill}
            width="48"
            height={48 * fill}
            fill="url(#noor-meter-gold)"
            className="transition-all duration-1000"
          />
        </g>
      </svg>
      <span className="text-sm font-bold leading-tight text-[#fff8e6]">
        {lit}/{total}
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#f5c451]">Noor</span>
      </span>
    </div>
  );
}

/** Siraj the Lantern (no face) floats beside the next island to visit. */
function Siraj({ side }: { side: "left" | "right" }) {
  return (
    <div
      className={`kw-float pointer-events-none absolute top-2 flex flex-col items-center ${side === "right" ? "left-[calc(100%-8px)]" : "right-[calc(100%-8px)]"}`}
      style={{ animationDuration: "3.2s" }}
    >
      <span className="clay mb-1 whitespace-nowrap px-3 py-1 text-xs font-bold [--clay:#fff4dc] [border-radius:14px]">
        Start here!
        <span lang="ur" dir="rtl" className="urdu-text block text-center text-xs font-normal leading-[1.9]">
          یہاں سے شروع کریں
        </span>
      </span>
      <svg viewBox="0 0 48 64" className="w-11" aria-hidden>
        <defs>
          <radialGradient id="siraj-light">
            <stop offset="0" stopColor="#fffbe0" />
            <stop offset="0.5" stopColor="#ffd56b" stopOpacity="0.85" />
            <stop offset="1" stopColor="#f5c451" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle className="kw-flicker" cx="24" cy="38" r="24" fill="url(#siraj-light)" />
        <path d="M24 2a5 5 0 0 1 5 5h-10a5 5 0 0 1 5-5Z" fill="#3cc6b4" />
        <rect x="12" y="8" width="24" height="7" rx="3.5" fill="#3cc6b4" />
        <rect x="14" y="15" width="20" height="30" rx="8" fill="#fff1b8" fillOpacity="0.55" stroke="#f5c451" strokeWidth="2.5" />
        <ellipse className="kw-flicker" cx="24" cy="31" rx="4" ry="7" fill="#fffbe0" />
        <rect x="12" y="45" width="24" height="7" rx="3.5" fill="#3cc6b4" />
      </svg>
    </div>
  );
}
