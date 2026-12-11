"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  ArrowsLeftRightIcon,
  ChalkboardTeacherIcon,
  GiftIcon,
  HeartIcon,
  MoonStarsIcon,
  StarIcon,
  DoorOpenIcon,
  LockSimpleIcon,
  QuestionIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react";
import { ProfileAvatar } from "@/components/profiles/ProfileAvatar";
import { markTourSeen, type KidsProgress } from "@/lib/kids/progress";
import type { Profile } from "@/lib/profiles";
import { isUnlocked, STAGES, type Stage } from "@/lib/kids/stages";
import { NoorMeter } from "./NoorMeter";
import { WithSalawat } from "./Salawat";
import { KidsTour, type TourStep } from "./KidsTour";
import { Stars } from "./Scenery";
import { Siraj } from "./Siraj";
import { StageMedallion, type StageState } from "./StageMedallion";

/**
 * The Noor World map: every stage on one path, from the basics upward, night at the top and dawn at the
 * bottom. Stages open one after another. Every open stage is a large labelled link, so the map works with
 * taps, a keyboard and screen readers.
 */

/** Height of one step of the path, in px */
const ROW = 150;
/** Horizontal centre of each stage medallion (%), alternating left and right */
const xOf = (i: number) => (i % 2 === 0 ? 28 : 72);
const yOf = (i: number) => i * ROW + ROW / 2;

function stateOf(stage: Stage, done: ReadonlySet<string>, currentId: string | undefined): StageState {
  if (done.has(stage.id)) return "done";
  if (stage.id === currentId) return "current";
  return isUnlocked(stage, done) ? "open" : "locked";
}

/** The map's guided tour (interface words, written by us) */
const MAP_TOUR: TourStep[] = [
  {
    en: "Assalamu alaikum! I'm Siraj, your lantern. Let me show you around Noor World.",
    ur: "السلام علیکم! میں سراج ہوں، آپ کا چراغ۔ آئیں، میں آپ کو نور کی دنیا دکھاؤں۔",
  },
  {
    target: "current",
    en: "Start here. The glowing stage is your next lesson. Tap it to begin.",
    ur: "یہاں سے شروع کریں۔ چمکتا ہوا مرحلہ آپ کا اگلا سبق ہے۔ اسے دبائیں۔",
  },
  {
    target: "locked",
    en: "Stages open one by one. A locked stage opens when you finish the one before it.",
    ur: "مرحلے ایک ایک کر کے کھلتے ہیں۔ بند مرحلہ پچھلا مکمل کرنے پر کھلتا ہے۔",
  },
  {
    target: "meter",
    en: "This is your Noor meter. Every stage you finish adds more light.",
    ur: "یہ آپ کا نور میٹر ہے۔ ہر مرحلہ مکمل کرنے پر روشنی بڑھتی ہے۔",
  },
  {
    target: "door",
    en: "Want to see the Gate of Noor again? Tap the door.",
    ur: "نور کا دروازہ دوبارہ دیکھنا ہو تو دروازہ دبائیں۔",
  },
  {
    target: "grownups",
    en: "Grown-ups can switch profiles and go back to the app here.",
    ur: "بڑے یہاں سے پروفائل بدل سکتے ہیں اور ایپ میں واپس جا سکتے ہیں۔",
  },
  {
    target: "help",
    en: "Tap the question mark any time to see this tour again.",
    ur: "یہ رہنمائی دوبارہ دیکھنے کے لیے سوالیہ نشان دبائیں۔",
  },
];

export function WorldMap({
  progress,
  learner,
  onReplay,
  onSwitch,
}: {
  progress: KidsProgress;
  /** The child whose journey this is (null for a guest) */
  learner: Profile | null;
  onReplay: () => void;
  /** Lets another child take a turn (only when the family has more than one) */
  onSwitch?: () => void;
}) {
  const done = new Set(progress.done);
  const lit = STAGES.filter((stage) => done.has(stage.id)).length;
  const current = STAGES.find((stage) => !done.has(stage.id) && isUnlocked(stage, done));
  const firstLocked = STAGES.find((stage) => !done.has(stage.id) && stage.id !== current?.id && !isUnlocked(stage, done));
  const height = STAGES.length * ROW;

  // The tour opens by itself only the first time on this device (it counts as seen as soon as it shows, even if
  // the child leaves halfway), and again whenever the child asks for it.
  const [tourAsked, setTourAsked] = useState(false);
  const [tourShowing, setTourShowing] = useState(false);
  const tourOpen = tourAsked || tourShowing || !progress.tours.includes("map");
  const showTour = () => {
    setTourShowing(true);
    markTourSeen("map");
  };
  const closeTour = () => {
    setTourAsked(false);
    setTourShowing(false);
  };

  return (
    <div className="relative isolate flex min-h-svh flex-1 flex-col">
      {/* Night at the top, dawn at the bottom: the further the child goes, the brighter it gets */}
      <div
        aria-hidden
        className="absolute inset-0 -z-20 bg-[linear-gradient(180deg,#0b1026_0%,#1b1d52_30%,#3d2f72_58%,#8f5a86_82%,#e8956a_100%)]"
      />
      <Stars className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[70vh]" count={45} />

      <header className="sticky top-0 z-20 px-3 pt-3">
        <nav
          aria-label="Noor World"
          className="liquid-glass mx-auto flex max-w-xl items-center gap-2 bg-[#0b1026]/40 px-3 py-1.5"
        >
          <span data-tour="meter" className="rounded-full">
            <NoorMeter lit={lit} total={STAGES.length} />
          </span>
          <div className="min-w-0 flex-1 text-center leading-none">
            <p className="font-display-tight text-lg font-semibold text-[#fff8e6] sm:text-2xl">Noor World</p>
            <p lang="ur" className="urdu-text text-sm leading-[2] text-[#f5c451]">
              نور کی دنیا
            </p>
          </div>
          <BarButton onClick={onReplay} label="Open the door again" ur="دروازہ" tour="door">
            <DoorOpenIcon weight="duotone" className="size-6" aria-hidden />
          </BarButton>
          <BarButton href="/profiles" label="Grown-ups: profiles and the app" ur="بڑوں کے لیے" tour="grownups">
            <UsersThreeIcon weight="duotone" className="size-6" aria-hidden />
          </BarButton>
        </nav>
      </header>

      <main className="flex flex-1 flex-col items-center px-3 pb-24">
        <div className="kw-rise mt-8 max-w-md px-2 text-center">
          {learner && (
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-2 text-[#fff8e6] ring-1 ring-white/20">
              <ProfileAvatar avatar={learner.avatar} size="sm" />
              <span className="max-w-40 truncate font-bold">{learner.name}</span>
              {onSwitch && (
                <button
                  type="button"
                  onClick={onSwitch}
                  aria-label="Someone else's turn"
                  className="grid size-9 place-items-center rounded-full hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-[#f5c451]"
                >
                  <ArrowsLeftRightIcon weight="bold" aria-hidden />
                </button>
              )}
            </div>
          )}
          <h1 className="font-display-tight text-4xl font-semibold text-[#fff8e6] sm:text-5xl">
            {learner ? `${learner.name}'s journey` : "Your journey"}
          </h1>
          <p lang="ur" className="urdu-text mt-1 text-2xl leading-[2] text-[#f5c451]">
            آپ کا سفر
          </p>
          <p className="text-base font-semibold text-white/85">Finish a stage to open the next one.</p>
          <p lang="ur" className="urdu-text text-base text-white/75">
            ایک مرحلہ مکمل کریں، اگلا کھل جائے گا
          </p>
        </div>

        {!current && (
          <div className="clay kw-rise mt-8 max-w-md px-6 py-5 text-center [--clay:#fff4dc]">
            <p lang="ur" className="urdu-text text-3xl">
              ماشاءاللہ
            </p>
            <p className="mt-1 font-bold">You finished every stage!</p>
          </div>
        )}

        {/* Noorani Qaida: learn to read with the Qari, open from the start (not a locked stage) */}
        <Link
          href="/kids/qaida"
          className="clay clay-press mt-6 flex w-full max-w-md items-center gap-4 px-5 py-4 [--clay:#ffd86b] focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#f5c451]"
        >
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-white/55">
            <ChalkboardTeacherIcon weight="duotone" className="size-8" aria-hidden />
          </span>
          <span className="min-w-0 flex-1 text-left font-extrabold leading-tight">
            Noorani Qaida
            <span lang="ur" className="urdu-text block text-xl font-normal leading-[1.9]">
              نورانی قاعدہ
            </span>
            <span className="block text-sm font-bold text-[#3d2f72]">Learn to read with the Qari</span>
          </span>
          <Siraj className="kw-float w-9 shrink-0" gradientId="map-qaida-siraj" />
        </Link>

        {/* Roza diary: a star for every roza, badges to unlock */}
        <Link
          href="/kids/roza"
          className="clay clay-press mt-4 flex w-full max-w-md items-center gap-4 px-5 py-4 [--clay:#9fe3a8] focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#f5c451]"
        >
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-white/55">
            <MoonStarsIcon weight="duotone" className="size-8" aria-hidden />
          </span>
          <span className="min-w-0 flex-1 text-left font-extrabold leading-tight">
            My roza diary
            <span lang="ur" className="urdu-text block text-xl font-normal leading-[1.9]">
              میرے روزے
            </span>
            <span className="block text-sm font-bold text-[#1d5a45]">Light a star for every roza</span>
          </span>
          <StarIcon weight="fill" className="kw-float size-9 shrink-0 text-[#d9962b]" aria-hidden />
        </Link>

        {/* Good deeds chart: stickers for each good deed, and an Eid card */}
        <Link
          href="/kids/nekiyan"
          className="clay clay-press mt-3 flex w-full max-w-md items-center gap-4 px-5 py-4 [--clay:#ffd86b] focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#f5c451]"
        >
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-white/55">
            <HeartIcon weight="duotone" className="size-8" aria-hidden />
          </span>
          <span className="min-w-0 flex-1 text-left font-extrabold leading-tight">
            My good deeds
            <span lang="ur" className="urdu-text block text-xl font-normal leading-[1.9]">
              میری نیکیاں
            </span>
            <span className="block text-sm font-bold text-[#7a4b0c]">A sticker for every good deed</span>
          </span>
          <GiftIcon weight="fill" className="kw-float size-9 shrink-0 text-[#c2410c]" aria-hidden />
        </Link>

        <ol className="relative mt-6 w-full max-w-md" style={{ height }} aria-label="Stages">
          <PathLine done={done} height={height} />
          {STAGES.map((stage, i) => (
            <StageNode
              key={stage.id}
              stage={stage}
              index={i}
              state={stateOf(stage, done, current?.id)}
              tour={stage.id === current?.id ? "current" : stage.id === firstLocked?.id ? "locked" : undefined}
            />
          ))}
        </ol>
      </main>

      {/* Help: shows the guided tour again */}
      <button
        type="button"
        data-tour="help"
        onClick={() => setTourAsked(true)}
        aria-label="Show me around again"
        className="clay clay-press fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-30 grid size-14 place-items-center [--clay:#f5c451] [border-radius:999px]"
      >
        <QuestionIcon weight="bold" className="size-7" aria-hidden />
      </button>

      <KidsTour steps={MAP_TOUR} open={tourOpen} onShown={showTour} onClose={closeTour} />
    </div>
  );
}

/** Icon button with a short Urdu label under it (the English name is read by screen readers). */
function BarButton({
  label,
  ur,
  href,
  onClick,
  tour,
  children,
}: {
  label: string;
  ur: string;
  href?: string;
  onClick?: () => void;
  /** Name used by the guided tour to point at this button */
  tour?: string;
  children: ReactNode;
}) {
  const className =
    "flex min-h-14 min-w-14 flex-col items-center justify-center rounded-2xl px-2 text-[#fff8e6] transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#f5c451]";
  const body = (
    <>
      {children}
      <span lang="ur" className="urdu-text text-[12px] leading-[1.8]" aria-hidden>
        {ur}
      </span>
    </>
  );
  return href ? (
    <Link href={href} aria-label={label} className={className} data-tour={tour}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} aria-label={label} className={className} data-tour={tour}>
      {body}
    </button>
  );
}

function StageNode({ stage, index, state, tour }: { stage: Stage; index: number; state: StageState; tour?: string }) {
  const x = xOf(index);
  const labelRight = x < 50;
  const locked = state === "locked";
  // The medallion sits on the path; the label sits beside it, towards the middle of the screen.
  const anchor = labelRight ? { left: `calc(${x}% - 40px)` } : { right: `calc(${100 - x}% - 40px)` };

  const content = (
    <>
      <StageMedallion icon={stage.icon} hue={stage.hue} number={stage.number} state={state} />
      <span
        className={`clay w-40 px-3 py-1.5 text-center [border-radius:20px] ${locked ? "opacity-75 [--clay:#d9d6e8]" : "[--clay:#fff4dc]"}`}
      >
        <span lang="ur" className="urdu-text block text-base leading-[2.2]">
          <WithSalawat text={stage.ur} />
        </span>
        <span className="block text-xs font-bold leading-tight">
          <WithSalawat text={stage.en} />
        </span>
        {state === "current" && (
          <span className="mt-1 inline-block rounded-full bg-[#f5c451] px-2.5 py-0.5 text-[11px] font-extrabold">
            Start here · <span lang="ur">یہاں سے</span>
          </span>
        )}
        {locked && (
          <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#2a2350]/70">
            <LockSimpleIcon weight="bold" aria-hidden /> Locked
          </span>
        )}
      </span>
    </>
  );

  const row = `flex items-center gap-3 ${labelRight ? "" : "flex-row-reverse"}`;

  return (
    <li className="absolute -translate-y-1/2 rounded-[28px]" style={{ ...anchor, top: yOf(index) }} data-tour={tour}>
      {state === "current" && (
        <Siraj
          className={`kw-float pointer-events-none absolute -top-6 w-10 ${labelRight ? "-left-11" : "-right-11"}`}
          style={{ animationDuration: "3.2s" }}
        />
      )}
      {locked ? (
        <div className={row}>
          {content}
          <span className="sr-only">
            Stage {stage.number}, {stage.en}: locked. Finish stage {stage.number - 1} first.
          </span>
        </div>
      ) : (
        <Link
          href={`/kids/${stage.id}`}
          aria-label={`Stage ${stage.number}: ${stage.en}${state === "done" ? ", finished" : ""}`}
          className={`${row} group rounded-[28px] transition-transform hover:scale-[1.03] focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#f5c451]`}
        >
          {content}
        </Link>
      )}
    </li>
  );
}

/** The path between stages; segments after a finished stage glow gold. */
function PathLine({ done, height }: { done: ReadonlySet<string>; height: number }) {
  const segments = STAGES.slice(0, -1).map((stage, i) => {
    const [x1, y1, x2, y2] = [xOf(i), yOf(i), xOf(i + 1), yOf(i + 1)];
    const midY = (y1 + y2) / 2;
    return { id: stage.id, d: `M${x1} ${y1}C${x1} ${midY} ${x2} ${midY} ${x2} ${y2}`, lit: done.has(stage.id) };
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
            strokeOpacity={s.lit ? 0.35 : 0.1}
            strokeWidth={s.lit ? 16 : 12}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={s.d}
            fill="none"
            stroke={s.lit ? "#ffe08a" : "#fff4dc"}
            strokeOpacity={s.lit ? 1 : 0.45}
            strokeWidth={s.lit ? 5 : 3}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      ))}
    </svg>
  );
}
