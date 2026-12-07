"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowRightIcon, PauseIcon, PlayIcon, SkipForwardIcon, TranslateIcon } from "@phosphor-icons/react";
import type { KidsAyah } from "@/lib/kids/content";
import { DawnValley, Stars } from "./Scenery";
import { useAyahPlayer } from "./useAyahPlayer";

/**
 * The Gate of Noor (kids-world-plan.md §2.1). A carved door in the dark; the child taps it, the doors swing
 * open, light floods out, the night lifts like a curtain and a dawn valley appears. The door opens with
 * Bismillah (Quran 1:1), shown and recited exactly as the source gives it, with its Urdu translation read aloud.
 */

type Stage = "dark" | "opening" | "light" | "ayah";

export type GateCredits = { reciter: string; ur: string; en: string; urduVoice: string };

export function NoorGate({
  ayah,
  credits,
  onEnter,
}: {
  ayah: KidsAyah | null;
  credits: GateCredits;
  onEnter: () => void;
}) {
  const [stage, setStage] = useState<Stage>("dark");
  const timers = useRef<number[]>([]);
  const player = useAyahPlayer(ayah?.audio ?? null);
  const urduVoice = useAyahPlayer(ayah ? { url: ayah.urduAudio, timings: [] } : null);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((t) => window.clearTimeout(t));
  }, []);

  function openDoor() {
    if (stage !== "dark") return;
    // The tap is the user gesture that lets the recitation start as the light pours out.
    player.play();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStage("ayah");
      return;
    }
    setStage("opening");
    timers.current.push(
      window.setTimeout(() => setStage("light"), 1200),
      window.setTimeout(() => setStage("ayah"), 4300),
    );
  }

  function enter() {
    player.stop();
    urduVoice.stop();
    onEnter();
  }

  return (
    <section
      data-stage={stage}
      aria-label="The Gate of Noor"
      className="relative isolate flex min-h-svh flex-1 flex-col overflow-hidden"
    >
      <DawnValley className="absolute inset-0" />

      {/* The night, which lifts like a curtain */}
      <div className="noor-curtain absolute inset-0 z-[1] bg-[radial-gradient(120%_80%_at_50%_30%,#1b2150_0%,#0b1026_55%,#05071a_100%)]">
        <Stars className="absolute inset-0" />
      </div>

      {/* The door scene */}
      <div className="noor-door-wrap absolute inset-0 z-[2] flex flex-col items-center justify-center gap-6 px-6 pt-10">
        <p className="text-center text-sm font-semibold uppercase tracking-[0.25em] text-[#f5c451]/80">
          Noor World <span aria-hidden>·</span> <span lang="ur" className="urdu-text tracking-normal">نور کی دنیا</span>
        </p>
        <div className="relative">
          <HangingLamp className="kw-float absolute -left-16 top-4 w-12 sm:-left-24 sm:w-16" />
          <HangingLamp className="kw-float absolute -right-16 top-4 w-12 sm:-right-24 sm:w-16 [animation-delay:-2s]" />
          <button
            type="button"
            onClick={openDoor}
            data-open={stage === "dark" ? undefined : ""}
            aria-label="Open the door"
            className="noor-door relative block w-[min(58vw,270px)] rounded-t-[50%] focus-visible:outline-4 focus-visible:outline-offset-8 focus-visible:outline-[#f5c451]"
            style={{ aspectRatio: "240 / 360" }}
          >
            <Door />
          </button>
          {stage === "dark" && (
            <span
              aria-hidden
              className="kw-pulse-ring pointer-events-none absolute left-1/2 top-[58%] size-14 -translate-x-1/2 rounded-full border-2 border-[#f5c451]"
            />
          )}
        </div>
        <p
          className={`text-center text-lg font-bold text-[#fdf8ee] transition-opacity duration-300 ${stage === "dark" ? "" : "opacity-0"}`}
          aria-hidden={stage !== "dark"}
        >
          Tap the door
          <span lang="ur" dir="rtl" className="urdu-text mt-1 block text-xl font-normal text-[#f5c451]">
            دروازہ کھولیں
          </span>
        </p>
      </div>

      {/* The light pouring through */}
      <div className="noor-flood pointer-events-none absolute inset-0 z-[3]" aria-hidden />

      {stage === "ayah" && (
        <div className="relative z-[4] flex flex-1 items-center justify-center px-4 py-20">
          <div className="kw-plaque liquid-glass kw-rise w-full max-w-2xl bg-[#0b1026]/55 p-6 text-center sm:p-9">
            {ayah ? (
              <>
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#f5c451]">Quran {ayah.key}</p>
                <p lang="ar" dir="rtl" translate="no" className="quran-text mt-2 text-xl text-[#fff8e6] sm:text-2xl">
                  {ayah.words.map((word) => (
                    <span key={word.position}>
                      <span className="kw-word" data-active={player.activeWord === word.position ? "" : undefined}>
                        {word.text}
                      </span>{" "}
                    </span>
                  ))}
                </p>
                <div className="mx-auto my-4 h-px w-40 bg-gradient-to-r from-transparent via-[#f5c451] to-transparent" />
                <p lang="ur" dir="rtl" className="urdu-text text-lg text-[#fff8e6] sm:text-xl">
                  {ayah.urdu}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-white/80">&ldquo;{ayah.english}&rdquo;</p>
                <p className="mt-4 text-xs text-white/60">
                  Recited by {credits.reciter} · Urdu text: {credits.ur} · Urdu voice: {credits.urduVoice} (everyayah.com) · English:{" "}
                  {credits.en} · Quran Foundation
                </p>
              </>
            ) : (
              <p className="font-display-tight text-3xl text-[#fff8e6]">Welcome to Noor World</p>
            )}
            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
              {player.available && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      urduVoice.stop();
                      player.toggle();
                    }}
                    className="inline-flex min-h-14 items-center gap-2 rounded-full border border-white/30 px-5 font-semibold text-[#fff8e6] transition-colors hover:bg-white/10"
                  >
                    {player.playing ? <PauseIcon weight="fill" aria-hidden /> : <PlayIcon weight="fill" aria-hidden />}
                    {player.playing ? "Pause" : "Listen"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      player.stop();
                      urduVoice.toggle();
                    }}
                    className="inline-flex min-h-14 items-center gap-2 rounded-full border border-white/30 px-5 font-semibold text-[#fff8e6] transition-colors hover:bg-white/10"
                  >
                    {urduVoice.playing ? <PauseIcon weight="fill" aria-hidden /> : <TranslateIcon weight="bold" aria-hidden />}
                    <span lang="ur" className="urdu-text leading-[1.9]">ترجمہ</span>
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={enter}
                autoFocus
                className="clay clay-press inline-flex min-h-16 items-center gap-3 px-7 text-left font-bold [--clay:#f5c451]"
              >
                <span>
                  Enter Noor World
                  <span lang="ur" dir="rtl" className="urdu-text block text-base font-normal leading-[1.9]">
                    نور کی دنیا میں داخل ہوں
                  </span>
                </span>
                <ArrowRightIcon weight="bold" className="size-6" aria-hidden />
              </button>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={enter}
        className="liquid-glass absolute right-4 top-4 z-[5] inline-flex min-h-12 items-center gap-2 px-5 text-sm font-semibold text-[#fff8e6]"
      >
        Skip <SkipForwardIcon weight="fill" aria-hidden />
      </button>
    </section>
  );
}

/** The carved wood-and-brass door, its arch frame and the light waiting behind it. */
function Door() {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <>
      {/* Light behind the door */}
      <div
        className="absolute overflow-hidden"
        style={{ left: "8.33%", top: "11.1%", width: "83.33%", height: "88.9%", borderRadius: "50% 50% 0 0 / 34% 34% 0 0" }}
      >
        <div className="noor-glow absolute inset-0 bg-[radial-gradient(circle_at_50%_55%,#fffbe8_0%,#ffe08a_30%,#f5c451_60%,#c98b2a_100%)]" />
        <div className="noor-rays absolute -inset-1/2" />
      </div>
      {/* Thin line of light at the seam */}
      <div
        className="absolute left-1/2 w-[3px] -translate-x-1/2 bg-gradient-to-b from-transparent via-[#ffe08a] to-[#f5c451] blur-[1px]"
        style={{ top: "16%", bottom: 0 }}
      />
      {/* The two leaves */}
      <div className="absolute flex" style={{ left: "8.33%", top: "11.1%", width: "83.33%", height: "88.9%" }}>
        <div className="noor-door-leaf h-full w-1/2" data-side="left">
          <Leaf id={`${id}l`} />
        </div>
        <div className="noor-door-leaf h-full w-1/2" data-side="right">
          <Leaf id={`${id}r`} mirror />
        </div>
      </div>
      {/* The stone arch with brass trim, in front of everything */}
      <svg viewBox="0 0 240 360" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <linearGradient id={`${id}stone`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#3a3170" />
            <stop offset="1" stopColor="#1c1842" />
          </linearGradient>
          <linearGradient id={`${id}brass`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff0b5" />
            <stop offset="0.4" stopColor="#f5c451" />
            <stop offset="1" stopColor="#9a6a1c" />
          </linearGradient>
        </defs>
        <path
          fillRule="evenodd"
          d="M0 360V140Q0 36 120 6Q240 36 240 140V360ZM20 360V150Q20 62 120 40Q220 62 220 150V360Z"
          fill={`url(#${id}stone)`}
        />
        <path d="M20 360V150Q20 62 120 40Q220 62 220 150V360" fill="none" stroke={`url(#${id}brass)`} strokeWidth="4" />
        <path d="M4 360V140Q4 40 120 10Q236 40 236 140V360" fill="none" stroke={`url(#${id}brass)`} strokeWidth="2" opacity="0.6" />
        <GirihStar x={120} y={24} r={9} stroke={`url(#${id}brass)`} />
      </svg>
    </>
  );
}

/** One leaf of the door (the right leaf is the left one mirrored). */
function Leaf({ id, mirror = false }: { id: string; mirror?: boolean }) {
  const brass = `url(#${id}brass)`;
  return (
    <svg viewBox="0 0 100 320" preserveAspectRatio="none" className="h-full w-full" aria-hidden>
      <defs>
        <linearGradient id={`${id}wood`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#4a2810" />
          <stop offset="0.5" stopColor="#7a4a22" />
          <stop offset="1" stopColor="#5a3315" />
        </linearGradient>
        <linearGradient id={`${id}brass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff0b5" />
          <stop offset="0.45" stopColor="#f5c451" />
          <stop offset="1" stopColor="#9a6a1c" />
        </linearGradient>
      </defs>
      <g transform={mirror ? "translate(100 0) scale(-1 1)" : undefined}>
        <path d="M0 320V110Q0 20 100 0V320Z" fill={`url(#${id}wood)`} />
        {[18, 36, 58, 78].map((x) => (
          <path
            key={x}
            d={`M${x} 320C${x - 3} 260 ${x + 4} 200 ${x} 140S${x + 3} 60 ${x + 6} 30`}
            fill="none"
            stroke="#2e1708"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
        ))}
        <path d="M12 306V122Q12 50 90 26V306Z" fill="none" stroke={brass} strokeWidth="2.5" />
        <GirihStar x={52} y={176} r={20} stroke={brass} />
        <GirihStar x={52} y={260} r={12} stroke={brass} />
        <GirihStar x={58} y={100} r={11} stroke={brass} />
        {[134, 158, 196, 220, 244, 282].map((y) => (
          <circle key={y} cx="20" cy={y} r="2.4" fill={brass} />
        ))}
        <path d="M0 320V110Q0 20 100 0" fill="none" stroke={brass} strokeWidth="3" />
        <g className="noor-door-handle" style={{ transformOrigin: "88px 184px" }}>
          <rect x="84" y="170" width="8" height="18" rx="3" fill={brass} />
          <circle cx="88" cy="196" r="8" fill="none" stroke={brass} strokeWidth="3" />
        </g>
      </g>
    </svg>
  );
}

/** An eight-pointed star (two overlapping squares), the simplest girih motif. */
function GirihStar({ x, y, r, stroke }: { x: number; y: number; r: number; stroke: string }) {
  const side = r * 1.42;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-side / 2} y={-side / 2} width={side} height={side} fill="none" stroke={stroke} strokeWidth="2" />
      <rect
        x={-side / 2}
        y={-side / 2}
        width={side}
        height={side}
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        transform="rotate(45)"
      />
      <circle r={r * 0.22} fill={stroke} />
    </g>
  );
}

/** A small brass lantern with a flickering flame, hanging beside the door. */
function HangingLamp({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 130" className={className} aria-hidden>
      <defs>
        <radialGradient id="lamp-flame">
          <stop offset="0" stopColor="#fffbe0" />
          <stop offset="0.45" stopColor="#ffd56b" stopOpacity="0.9" />
          <stop offset="1" stopColor="#f5c451" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="lamp-brass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff0b5" />
          <stop offset="0.5" stopColor="#f5c451" />
          <stop offset="1" stopColor="#8a5c16" />
        </linearGradient>
      </defs>
      <path d="M30 0V38" stroke="#a47a2c" strokeWidth="1.5" strokeDasharray="3 2" />
      <path d="M18 44L30 36L42 44Z" fill="url(#lamp-brass)" />
      <circle className="kw-flicker" cx="30" cy="70" r="28" fill="url(#lamp-flame)" />
      <path d="M17 46H43L39 96H21Z" fill="#ffe7a1" fillOpacity="0.35" stroke="url(#lamp-brass)" strokeWidth="2.5" />
      <path d="M30 48V94M20 70H40" stroke="url(#lamp-brass)" strokeWidth="1.2" opacity="0.7" />
      <ellipse className="kw-flicker" cx="30" cy="74" rx="4" ry="7" fill="#fff6c8" />
      <path d="M19 96H41L36 104H24Z" fill="url(#lamp-brass)" />
    </svg>
  );
}
