"use client";

import Link from "next/link";
import { useId, useSyncExternalStore } from "react";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { Stars } from "@/components/kids/Scenery";
import { EXPECTED_FIRST_NIGHT, nightOn, readTaraweehStart, subscribeTaraweehStart, TOTAL_NIGHTS } from "@/lib/ramadan";
import { cn } from "@/lib/cn";

/**
 * The welcome to Ramadan: a countdown to the first night, then "Ramadan Mubarak" with the night number, then Eid.
 * The first night is the user's own date (set on Tonight, dio:v1:taraweeh-start) or the expected one; the real date
 * depends on the moon sighting where they live, and the card says so. Reads only; nothing leaves the device.
 * - "hero":    the top of the Ramadan page
 * - "band":    the landing page, right below the hero
 * - "compact": the right-hand rail and the dashboard
 */

/* ------------------------------- Clock and phase ------------------------------- */

function subscribeClock(onTick: () => void) {
  const id = window.setInterval(onTick, 1000);
  return () => window.clearInterval(id);
}
const readSecond = () => Math.floor(Date.now() / 1000);
const serverSecond = () => null;
const serverStart = () => null;

type Phase =
  | { kind: "before"; ms: number }
  | { kind: "first-night" }
  | { kind: "during"; night: number }
  | { kind: "after" };

function phaseAt(nowMs: number, start: string): Phase {
  const startMs = new Date(`${start}T00:00:00`).getTime();
  if (nowMs < startMs) return { kind: "before", ms: startMs - nowMs };
  const night = nightOn(start, new Date(nowMs));
  if (night === 1) return { kind: "first-night" };
  if (night !== null) return { kind: "during", night };
  return { kind: "after" };
}

/** null until the page runs in the browser (the server cannot know the user's clock or saved date). */
function useRamadan() {
  const second = useSyncExternalStore(subscribeClock, readSecond, serverSecond);
  const saved = useSyncExternalStore(subscribeTaraweehStart, readTaraweehStart, serverStart);
  if (second === null) return null;
  const start = saved ?? EXPECTED_FIRST_NIGHT;
  return { start, own: saved !== null, phase: phaseAt(second * 1000, start) };
}

type State = ReturnType<typeof useRamadan>;

function split(ms: number) {
  const total = Math.floor(ms / 1000);
  return {
    days: Math.floor(total / 86_400),
    hours: Math.floor((total % 86_400) / 3_600),
    minutes: Math.floor((total % 3_600) / 60),
    seconds: total % 60,
  };
}

function longDate(iso: string, addDays = 0): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + addDays);
  return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

const TITLES: Record<Phase["kind"], { en: string; ur: string }> = {
  before: { en: "Ramadan is on its way", ur: "رمضان آنے والا ہے" },
  "first-night": { en: "Ramadan begins tonight", ur: "آج رات سے رمضان" },
  during: { en: "Ramadan Mubarak", ur: "رمضان مبارک" },
  after: { en: "Eid Mubarak", ur: "عید مبارک" },
};

/* ---------------------------------- Artwork ---------------------------------- */

/** A gold crescent with a small star: drawn, not a font glyph, so it is crisp at any size. */
export function Crescent({ className }: { className?: string }) {
  const id = `rm${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff1c1" />
          <stop offset="0.55" stopColor="#f5c451" />
          <stop offset="1" stopColor="#c98b2a" />
        </linearGradient>
        <mask id={`${id}-cut`}>
          <rect width="64" height="64" fill="white" />
          <circle cx="40" cy="24" r="21" fill="black" />
        </mask>
      </defs>
      <circle cx="30" cy="32" r="24" fill={`url(#${id}-gold)`} mask={`url(#${id}-cut)`} />
      <path d="M50 36l1.8 4.2 4.2 1.8-4.2 1.8L50 48l-1.8-4.2-4.2-1.8 4.2-1.8z" fill={`url(#${id}-gold)`} />
    </svg>
  );
}

/** A hanging lantern (fanous) that sways gently; still when the reader prefers reduced motion. */
function Lantern({ className, delay = "0s" }: { className?: string; delay?: string }) {
  const id = `rm${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg viewBox="0 0 40 120" className={cn("rm-sway", className)} style={{ animationDelay: delay }} aria-hidden>
      <defs>
        <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#9a6a1c" />
          <stop offset="0.5" stopColor="#f5c451" />
          <stop offset="1" stopColor="#9a6a1c" />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="0.5" cy="0.55" r="0.6">
          <stop offset="0" stopColor="#fff6d8" />
          <stop offset="0.6" stopColor="#f5c451" stopOpacity="0.85" />
          <stop offset="1" stopColor="#c98b2a" stopOpacity="0.4" />
        </radialGradient>
      </defs>
      <line x1="20" y1="0" x2="20" y2="44" stroke="#f5c451" strokeOpacity="0.55" strokeWidth="1" />
      <circle cx="20" cy="46" r="3" fill="none" stroke={`url(#${id}-metal)`} strokeWidth="1.5" />
      <path d="M12 58 L20 49 L28 58 Z" fill={`url(#${id}-metal)`} />
      <path d="M10 60 h20 l-2 34 h-16 z" fill={`url(#${id}-glow)`} stroke={`url(#${id}-metal)`} strokeWidth="1.5" />
      <path d="M20 64 q6 8 0 26 q-6 -18 0 -26z" fill="#fff6d8" opacity="0.7" />
      <path d="M8 58 h24 v3 h-24z M10 93 h20 v3 h-20z" fill={`url(#${id}-metal)`} />
      <path d="M16 96 h8 l-4 7z" fill={`url(#${id}-metal)`} />
    </svg>
  );
}

/* ----------------------------------- Tiles ----------------------------------- */

const UNITS = [
  { key: "days", en: "Days", short: "Days", ur: "دن" },
  { key: "hours", en: "Hours", short: "Hrs", ur: "گھنٹے" },
  { key: "minutes", en: "Minutes", short: "Min", ur: "منٹ" },
  { key: "seconds", en: "Seconds", short: "Sec", ur: "سیکنڈ" },
] as const;

function Tiles({ ms, size }: { ms: number | null; size: "lg" | "md" | "sm" }) {
  const parts = ms === null ? null : split(ms);
  const spoken = parts ? `${parts.days} days, ${parts.hours} hours and ${parts.minutes} minutes to go` : "Loading";
  return (
    <div role="timer" aria-label={spoken} className={cn("grid grid-cols-4", size === "sm" ? "gap-1.5" : "gap-2 sm:gap-3")}>
      {UNITS.map((unit) => {
        const value = parts ? parts[unit.key] : null;
        return (
          <div
            key={unit.key}
            aria-hidden
            className={cn(
              "glass-night relative overflow-hidden text-center",
              size === "lg" && "rounded-2xl px-1 py-4 sm:rounded-3xl sm:py-6",
              size === "md" && "rounded-2xl px-1 py-3.5 sm:py-4",
              size === "sm" && "rounded-xl px-0.5 py-2",
            )}
          >
            {/* light catching the top edge */}
            <span className="absolute inset-x-3 top-0 h-px bg-[linear-gradient(90deg,transparent,#f5c451aa,transparent)]" />
            <span
              className={cn(
                "block bg-[linear-gradient(180deg,#fff6d8_0%,#f5c451_55%,#c98b2a_100%)] bg-clip-text font-semibold tabular-nums leading-none text-transparent",
                size === "lg" && "font-display-tight text-4xl sm:text-6xl lg:text-7xl",
                size === "md" && "font-display-tight text-3xl sm:text-5xl",
                size === "sm" && "text-xl",
              )}
            >
              {value === null ? "--" : String(value).padStart(2, "0")}
            </span>
            <span
              className={cn(
                "mt-1.5 block font-semibold uppercase text-white/70",
                size === "sm" ? "text-[9px] tracking-[0.12em]" : "text-[10px] tracking-[0.2em] sm:text-xs",
              )}
            >
              {size === "sm" ? unit.short : unit.en}
            </span>
            {size === "lg" && (
              <span lang="ur" className="urdu-text mt-2 block text-xs leading-[1.9] text-white/55 sm:text-sm">
                {unit.ur}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Night N of 30 as a slim gold bar */
function NightBar({ night }: { night: number }) {
  return (
    <div
      role="progressbar"
      aria-label="Nights of Ramadan"
      aria-valuemin={1}
      aria-valuemax={TOTAL_NIGHTS}
      aria-valuenow={night}
      aria-valuetext={`Night ${night} of ${TOTAL_NIGHTS}`}
      className="h-2 overflow-hidden rounded-full bg-white/10 ring-1 ring-white/10"
    >
      <div
        className="h-full rounded-full bg-[linear-gradient(90deg,#c98b2a,#f5c451,#fff1c1)]"
        style={{ width: `${(night / TOTAL_NIGHTS) * 100}%` }}
      />
    </div>
  );
}

/* --------------------------------- Variants --------------------------------- */

const NIGHT_SKY = "bg-[linear-gradient(160deg,#0b1026_0%,#1b1d52_45%,#3d2f72_80%,#6e4a82_100%)]";

export function RamadanCountdown({ variant, className }: { variant: "hero" | "band" | "compact"; className?: string }) {
  const state = useRamadan();
  if (variant === "hero") return <Hero state={state} className={className} />;
  if (variant === "band") return <Band state={state} className={className} />;
  return <Compact state={state} className={className} />;
}

/** A wide band for the landing page: the welcome on one side, the countdown on the other. */
function Band({ state, className }: { state: State; className?: string }) {
  const phase = state?.phase;
  const title = TITLES[phase?.kind ?? "before"];
  return (
    <section
      aria-labelledby="ramadan-band-title"
      className={cn(
        "relative isolate overflow-hidden rounded-[2rem] px-6 py-8 text-[#fff8e6] shadow-[0_30px_60px_-30px_rgba(11,16,38,0.95)] ring-1 ring-[#f5c451]/30 sm:px-10 sm:py-10",
        className,
      )}
    >
      <div aria-hidden className={cn("absolute inset-0 -z-20", NIGHT_SKY)} />
      <Stars className="pointer-events-none absolute inset-0 -z-10" count={40} />
      <Lantern className="absolute right-[4%] top-0 hidden w-8 lg:block" />
      <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:gap-12">
        <div className="flex items-start gap-5 lg:max-w-md">
          <Crescent className="kw-float w-14 shrink-0 sm:w-16" />
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#f5c451]">Ramadan 1448</p>
            <h2 id="ramadan-band-title" className="font-display-tight mt-1 text-3xl font-semibold sm:text-4xl">
              {title.en}
            </h2>
            <p lang="ur" className="urdu-text text-xl text-[#f5c451]">
              {title.ur}
            </p>
            <p className="mt-2 text-sm leading-6 text-white/75">
              {state
                ? `${state.own ? "Your first night" : "First night expected"} ${longDate(state.start)}, depending on the moon sighting where you live.`
                : "First night expected in early February 2027, depending on the moon sighting where you live."}
            </p>
          </div>
        </div>
        <div className="min-w-0 flex-1">
          {(!phase || phase.kind === "before") && <Tiles ms={phase?.kind === "before" ? phase.ms : null} size="md" />}
          {phase?.kind === "during" && (
            <div>
              <p className="font-display-tight text-3xl">
                Night {phase.night} <span className="text-white/60">of {TOTAL_NIGHTS}</span>
              </p>
              <div className="mt-3">
                <NightBar night={phase.night} />
              </div>
            </div>
          )}
          {phase?.kind === "first-night" && <p className="text-lg text-white/85">The first Taraweeh is tonight.</p>}
          {phase?.kind === "after" && <p className="text-lg text-white/85">Ramadan 1448 has ended. Keep its good habits close.</p>}
          <Link
            href="/ramadan"
            className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#f5c451] px-6 text-sm font-semibold text-[#2a2350] shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_10px_24px_-10px_rgba(245,196,81,0.9)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c451]"
          >
            Get ready for Ramadan
            <ArrowRightIcon size={16} weight="bold" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}

function Hero({ state, className }: { state: State; className?: string }) {
  const phase = state?.phase;
  const title = TITLES[phase?.kind ?? "before"];
  const started = phase !== undefined && phase.kind !== "before";
  return (
    <section
      aria-labelledby="ramadan-title"
      className={cn(
        "relative isolate overflow-hidden rounded-[2rem] px-5 pb-10 pt-14 text-[#fff8e6] shadow-[0_30px_60px_-30px_rgba(11,16,38,0.95)] ring-1 ring-[#f5c451]/30 sm:px-10 sm:pb-14 sm:pt-16",
        className,
      )}
    >
      <div aria-hidden className={cn("absolute inset-0 -z-20", NIGHT_SKY)} />
      <Stars className="pointer-events-none absolute inset-0 -z-10" count={60} />
      {/* soft moonlight behind the crescent */}
      <div
        aria-hidden
        className="absolute left-1/2 top-6 -z-10 size-72 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(245,196,81,0.28),transparent_65%)]"
      />
      {/* an arch, like the mihrab of a masjid, framing the welcome */}
      <svg
        aria-hidden
        viewBox="0 0 400 300"
        preserveAspectRatio="none"
        className="absolute left-6 top-4 -z-10 h-[85%] w-[calc(100%-3rem)] opacity-30"
      >
        <path d="M10 300 V120 Q10 20 200 6 Q390 20 390 120 V300" fill="none" stroke="#f5c451" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
      </svg>
      <Lantern className="absolute left-[6%] top-0 w-7 sm:w-10" />
      <Lantern className="absolute right-[6%] top-0 w-7 sm:w-10" delay="-1.4s" />
      <Lantern className="absolute right-[18%] top-0 hidden w-6 opacity-80 md:block" delay="-2.6s" />

      <div className="mx-auto max-w-3xl text-center">
        <Crescent className="kw-float mx-auto w-16 sm:w-20" />
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.28em] text-[#f5c451]">
          Ahlan wa sahlan<span className="hidden sm:inline"> · </span>
          <span lang="ur" className="urdu-text mt-1 block text-base normal-case tracking-normal sm:mt-0 sm:inline">
            خوش آمدید، ماہِ رمضان
          </span>
        </p>
        <h1 id="ramadan-title" className="font-display-tight mt-3 text-4xl font-semibold sm:text-6xl">
          {title.en}
        </h1>
        <p lang="ur" className="urdu-text mt-1 text-2xl text-[#f5c451] sm:text-3xl">
          {title.ur}
        </p>

        <div className="mt-8">
          {(!phase || phase.kind === "before") && (
            <>
              <Tiles ms={phase?.kind === "before" ? phase.ms : null} size="lg" />
              <p className="mt-4 text-sm text-white/80">until the first night of Ramadan 1448</p>
            </>
          )}
          {phase?.kind === "first-night" && (
            <p className="text-lg text-white/85">The first Taraweeh is tonight. May it be a blessed month for you and your family.</p>
          )}
          {phase?.kind === "during" && (
            <div className="mx-auto max-w-md">
              <p className="font-display-tight text-3xl">
                Night {phase.night} <span className="text-white/60">of {TOTAL_NIGHTS}</span>
              </p>
              <div className="mt-3">
                <NightBar night={phase.night} />
              </div>
            </div>
          )}
          {phase?.kind === "after" && <p className="text-lg text-white/85">Ramadan 1448 has ended. Keep its good habits close.</p>}
        </div>

        <p className="mx-auto mt-6 max-w-xl text-sm leading-6 text-white/70">
          {state
            ? `${state.own ? "Your first night" : "Expected first night"}: ${longDate(state.start)}, first fast ${longDate(state.start, 1)}.`
            : "Expected first night: early February 2027."}{" "}
          {state?.own
            ? "You set this date on the Tonight page."
            : "The real date depends on the moon sighting where you live, so you can set your own."}
        </p>

        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href={started ? "/tonight" : "#prepare"}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#f5c451] px-7 text-sm font-semibold text-[#2a2350] shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_10px_24px_-10px_rgba(245,196,81,0.9)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c451]"
          >
            {started ? "Open tonight's Taraweeh" : "Get ready for Ramadan"}
            <ArrowRightIcon size={16} weight="bold" aria-hidden />
          </Link>
          <Link
            href="/tonight"
            className="inline-flex min-h-12 items-center justify-center rounded-full px-5 text-sm font-semibold text-white/85 ring-1 ring-white/20 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c451]"
          >
            {state?.own ? "Change your first night" : "Set your first night"}
          </Link>
        </div>
      </div>
    </section>
  );
}

function Compact({ state, className }: { state: State; className?: string }) {
  const phase = state?.phase;
  const title = TITLES[phase?.kind ?? "before"];
  return (
    <Link
      href="/ramadan"
      className={cn(
        "group relative isolate block overflow-hidden rounded-[1.25rem] p-3.5 text-[#fff8e6] shadow-[0_10px_24px_-14px_rgba(11,16,38,0.9)] ring-1 ring-[#f5c451]/35 transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c451]",
        className,
      )}
    >
      <div aria-hidden className={cn("absolute inset-0 -z-10", NIGHT_SKY)} />
      <Stars className="pointer-events-none absolute inset-0 -z-10 opacity-70" count={16} />
      <div className="flex items-center gap-2.5">
        <Crescent className="w-8 shrink-0" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-sm font-semibold">{title.en}</p>
          <p className="text-xs text-[#f5c451]">
            {phase?.kind === "during" ? `Night ${phase.night} of ${TOTAL_NIGHTS}` : "Ramadan 1448"}
          </p>
        </div>
        <ArrowRightIcon size={16} weight="bold" className="shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </div>
      {(!phase || phase.kind === "before") && (
        <div className="mt-3">
          <Tiles ms={phase?.kind === "before" ? phase.ms : null} size="sm" />
        </div>
      )}
      {phase?.kind === "during" && (
        <div className="mt-3">
          <NightBar night={phase.night} />
        </div>
      )}
      {phase?.kind === "first-night" && <p className="mt-2 text-xs text-white/80">The first Taraweeh is tonight.</p>}
    </Link>
  );
}
