"use client";

import { useState, type ReactNode, type RefObject } from "react";
import { PauseIcon } from "@phosphor-icons/react";

/**
 * Small pieces shared by every kind of lesson card in Noor World: the card title, the big sound button, the
 * gentle question feedback and the question logic (no timers, no scores).
 */

export type HeadingRef = RefObject<HTMLHeadingElement | null>;

/** Small label at the top of a card: icon, English and Urdu */
export function CardTitle({ icon, en, ur, headingRef }: { icon: ReactNode; en: string; ur: string; headingRef: HeadingRef }) {
  return (
    <h2
      ref={headingRef}
      tabIndex={-1}
      className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-[0.16em] text-[#7a5a14] outline-none"
    >
      <span className="clay grid size-9 place-items-center rounded-full [--clay:#ffe08a]">{icon}</span>
      {en}
      <span aria-hidden>·</span>
      <span lang="ur" className="urdu-text text-base font-normal normal-case tracking-normal">
        {ur}
      </span>
    </h2>
  );
}

/** A big clay sound button with a two-line label (English and Urdu) */
export function SoundButton({
  playing,
  onClick,
  icon,
  en,
  ur,
  hue,
  tour,
}: {
  playing: boolean;
  onClick: () => void;
  icon: ReactNode;
  en: string;
  ur: string;
  hue: string;
  /** Name used by the guided tour to point at this button */
  tour?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={playing}
      data-tour={tour}
      className="clay clay-press flex min-h-16 flex-1 items-center justify-center gap-3 px-4"
      style={{ ["--clay" as string]: hue }}
    >
      <span className="grid size-11 place-items-center rounded-full bg-white/50">
        {playing ? <PauseIcon weight="fill" className="size-6" aria-hidden /> : icon}
      </span>
      <span className="text-left font-extrabold leading-tight">
        {en}
        <span lang="ur" className="urdu-text block text-base font-normal leading-[1.9]">
          {ur}
        </span>
      </span>
    </button>
  );
}

/** Shared feedback line under a question: no timers, no scores. */
export function Feedback({ right, wrong, revealed }: { right: boolean; wrong: number; revealed: boolean }) {
  return (
    <p className="mt-5 min-h-14 text-center text-lg font-extrabold" aria-live="polite">
      {right && (
        <>
          Correct! <span lang="ur" className="urdu-text font-normal">شاباش!</span>
        </>
      )}
      {!right && wrong === 1 && (
        <>
          Try again <span lang="ur" className="urdu-text font-normal">دوبارہ کوشش کریں</span>
        </>
      )}
      {revealed && (
        <>
          Here is the answer <span lang="ur" className="urdu-text font-normal">یہ رہا صحیح جواب</span>
        </>
      )}
    </p>
  );
}

/** One wrong answer gets "Try again"; after two, the right answer is shown and the child can go on. */
export function useQuestion(answer: string, onSolved: () => void) {
  const [wrong, setWrong] = useState<string[]>([]);
  const [right, setRight] = useState(false);
  const revealed = !right && wrong.length >= 2;
  const finished = right || revealed;

  function pick(id: string) {
    if (finished || wrong.includes(id)) return;
    if (id === answer) {
      setRight(true);
      onSolved();
    } else {
      setWrong([...wrong, id]);
      if (wrong.length + 1 >= 2) onSolved();
    }
  }

  const stateOf = (id: string) => (id === answer && finished ? "right" : wrong.includes(id) ? "wrong" : undefined);
  return { pick, stateOf, finished, right, revealed, wrongCount: wrong.length };
}
