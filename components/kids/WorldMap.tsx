"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { DoorOpenIcon, LockSimpleIcon, UsersThreeIcon } from "@phosphor-icons/react";
import type { KidsProgress } from "@/lib/kids/progress";
import { isUnlocked, STAGES, type Stage } from "@/lib/kids/stages";
import { NoorMeter } from "./NoorMeter";
import { WithSalawat } from "./Salawat";
import { Stars } from "./Scenery";
import { StageMedallion, type StageState } from "./StageMedallion";

/**
 * The Noor World map: twelve stages on one path, from the basics upward, night at the top and dawn at the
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

export function WorldMap({ progress, onReplay }: { progress: KidsProgress; onReplay: () => void }) {
  const done = new Set(progress.done);
  const lit = STAGES.filter((stage) => done.has(stage.id)).length;
  const current = STAGES.find((stage) => !done.has(stage.id) && isUnlocked(stage, done));
  const height = STAGES.length * ROW;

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
          <NoorMeter lit={lit} total={STAGES.length} />
          <div className="min-w-0 flex-1 text-center leading-none">
            <p className="font-display-tight text-lg font-semibold text-[#fff8e6] sm:text-2xl">Noor World</p>
            <p lang="ur" className="urdu-text text-sm leading-[2] text-[#f5c451]">
              نور کی دنیا
            </p>
          </div>
          <BarButton onClick={onReplay} label="Open the door again" ur="دروازہ">
            <DoorOpenIcon weight="duotone" className="size-6" aria-hidden />
          </BarButton>
          <BarButton href="/dashboard" label="Grown-ups: back to the app" ur="بڑوں کے لیے">
            <UsersThreeIcon weight="duotone" className="size-6" aria-hidden />
          </BarButton>
        </nav>
      </header>

      <main className="flex flex-1 flex-col items-center px-3 pb-24">
        <div className="kw-rise mt-8 max-w-md px-2 text-center">
          <h1 className="font-display-tight text-4xl font-semibold text-[#fff8e6] sm:text-5xl">Your journey</h1>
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

        <ol className="relative mt-6 w-full max-w-md" style={{ height }} aria-label="Stages">
          <PathLine done={done} height={height} />
          {STAGES.map((stage, i) => (
            <StageNode key={stage.id} stage={stage} index={i} state={stateOf(stage, done, current?.id)} />
          ))}
        </ol>
      </main>
    </div>
  );
}

/** Icon button with a short Urdu label under it (the English name is read by screen readers). */
function BarButton({
  label,
  ur,
  href,
  onClick,
  children,
}: {
  label: string;
  ur: string;
  href?: string;
  onClick?: () => void;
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
    <Link href={href} aria-label={label} className={className}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} aria-label={label} className={className}>
      {body}
    </button>
  );
}

function StageNode({ stage, index, state }: { stage: Stage; index: number; state: StageState }) {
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
    <li className="absolute -translate-y-1/2" style={{ ...anchor, top: yOf(index) }}>
      {state === "current" && <Siraj side={labelRight ? "left" : "right"} />}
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

/** Siraj the Lantern (no face) floats beside the stage to do next. */
function Siraj({ side }: { side: "left" | "right" }) {
  return (
    <svg
      viewBox="0 0 48 64"
      aria-hidden
      className={`kw-float pointer-events-none absolute -top-6 w-10 ${side === "left" ? "-left-11" : "-right-11"}`}
      style={{ animationDuration: "3.2s" }}
    >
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
  );
}
