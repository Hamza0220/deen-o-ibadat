"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowSquareOutIcon,
  BooksIcon,
  PauseIcon,
  PlayIcon,
  PuzzlePieceIcon,
  SpeakerHighIcon,
} from "@phosphor-icons/react";
import type { IslandChoice, IslandContent, KidsAyah, KidsHadith, KidsQuiz, KidsSource } from "@/lib/kids/content";
import type { Island } from "@/lib/kids/islands";
import { markIslandDone } from "@/lib/kids/progress";
import { Landmark } from "./Landmark";
import type { GateCredits } from "./NoorGate";
import { useAyahPlayer } from "./useAyahPlayer";

/**
 * The four kinds of card inside an island (kids-world-plan.md §2.3): Listen, Words, Remember (quiz) and
 * Noor collected. One idea per card, big buttons, Urdu first with English under it. All religious text comes
 * from the source unchanged; only the interface words are ours.
 */

type Card =
  | { kind: "listen"; source: KidsSource }
  | { kind: "words"; ayah: KidsAyah }
  | { kind: "quiz"; quiz: KidsQuiz }
  | { kind: "reward" };

export type NextIsland = { id: string; en: string; ur: string } | null;

function buildCards(island: Island, content: IslandContent): Card[] {
  const practice = content.sources.find((s): s is KidsAyah => s.kind === "ayah" && s.key === island.practice);
  return [
    ...content.sources.map((source): Card => ({ kind: "listen", source })),
    ...(practice ? [{ kind: "words", ayah: practice } as const] : []),
    ...content.quiz.map((quiz): Card => ({ kind: "quiz", quiz })),
    { kind: "reward" },
  ];
}

export function LessonCards({
  island,
  content,
  next,
  credits,
}: {
  island: Island;
  content: IslandContent;
  next: NextIsland;
  credits: GateCredits;
}) {
  const cards = buildCards(island, content);
  const [step, setStep] = useState(0);
  const [solved, setSolved] = useState<number[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const card = cards[step];
  const canGoOn = card.kind !== "quiz" || solved.includes(step);

  // Moving to a new card puts keyboard and screen-reader focus on its heading.
  useEffect(() => {
    if (step > 0) heading.current?.focus();
  }, [step]);

  if (content.sources.length === 0) {
    return (
      <div className="kw-card mt-6 p-6 text-center">
        <p className="font-bold">This island could not load right now.</p>
        <p lang="ur" dir="rtl" className="urdu-text mt-1">
          یہ جزیرہ ابھی نہیں کھل سکا۔ تھوڑی دیر بعد دوبارہ کوشش کریں۔
        </p>
        <Link href="/kids" className="clay clay-press mt-4 inline-flex min-h-14 items-center px-6 font-bold [--clay:#f5c451]">
          Back to the map
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-6">
      <ol className="flex items-center justify-center gap-2" aria-label={`Card ${step + 1} of ${cards.length}`}>
        {cards.map((c, i) => (
          <li
            key={i}
            aria-hidden
            className={`h-2.5 rounded-full transition-all duration-300 ${i === step ? "w-8 bg-[#f5c451]" : i < step ? "w-2.5 bg-[#f5c451]/70" : "w-2.5 bg-white/30"}`}
          />
        ))}
      </ol>

      <section key={step} className="kw-card kw-rise mt-4 p-5 sm:p-8">
        {card.kind === "listen" && card.source.kind === "ayah" && (
          <ListenAyah ayah={card.source} credits={credits} headingRef={heading} />
        )}
        {card.kind === "listen" && card.source.kind === "hadith" && (
          <ListenHadith hadith={card.source} headingRef={heading} />
        )}
        {card.kind === "words" && <Words ayah={card.ayah} headingRef={heading} />}
        {card.kind === "quiz" && (
          <Quiz
            quiz={card.quiz}
            headingRef={heading}
            onSolved={() => setSolved((s) => (s.includes(step) ? s : [...s, step]))}
          />
        )}
        {card.kind === "reward" && <Reward island={island} next={next} headingRef={heading} />}
      </section>

      {card.kind !== "reward" && (
        <nav className="mt-5 flex items-center justify-between gap-3" aria-label="Cards">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="clay clay-press inline-flex min-h-14 items-center gap-2 px-5 font-bold [--clay:#fff4dc] disabled:pointer-events-none disabled:opacity-40"
          >
            <ArrowLeftIcon weight="bold" className="size-5" aria-hidden />
            Back
          </button>
          <button
            type="button"
            onClick={() => setStep((s) => Math.min(cards.length - 1, s + 1))}
            disabled={!canGoOn}
            className="clay clay-press inline-flex min-h-14 items-center gap-3 px-6 font-bold [--clay:#f5c451] disabled:pointer-events-none disabled:opacity-40"
          >
            <span className="text-left leading-tight">
              Next
              <span lang="ur" dir="rtl" className="urdu-text block text-sm font-normal leading-[1.9]">
                آگے
              </span>
            </span>
            <ArrowRightIcon weight="bold" className="size-5" aria-hidden />
          </button>
        </nav>
      )}
    </div>
  );
}

type HeadingRef = RefObject<HTMLHeadingElement | null>;

/** Small label at the top of a card: icon, English and Urdu */
function CardTitle({ icon, en, ur, headingRef }: { icon: ReactNode; en: string; ur: string; headingRef: HeadingRef }) {
  return (
    <h2
      ref={headingRef}
      tabIndex={-1}
      className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-[0.18em] text-[#7a5a14] outline-none"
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

function PlayButton({ playing, onClick, size = "lg" }: { playing: boolean; onClick: () => void; size?: "lg" | "md" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={playing ? "Pause the recitation" : "Play the recitation"}
      className={`clay clay-press grid place-items-center rounded-full [--clay:#3cc6b4] ${size === "lg" ? "size-20" : "size-16"}`}
    >
      {playing ? (
        <PauseIcon weight="fill" className="size-8 text-[#0b1026]" aria-hidden />
      ) : (
        <PlayIcon weight="fill" className="size-8 translate-x-0.5 text-[#0b1026]" aria-hidden />
      )}
    </button>
  );
}

function ListenAyah({ ayah, credits, headingRef }: { ayah: KidsAyah; credits: GateCredits; headingRef: HeadingRef }) {
  const player = useAyahPlayer(ayah.audio);
  return (
    <>
      <CardTitle icon={<SpeakerHighIcon weight="fill" className="size-5" aria-hidden />} en="Listen" ur="سنیں" headingRef={headingRef} />
      <p lang="ar" dir="rtl" translate="no" className="quran-text mt-4 text-center text-2xl sm:text-3xl">
        {ayah.words.map((word) => (
          <span key={word.position}>
            <span className="kw-word" data-active={player.activeWord === word.position ? "" : undefined}>
              {word.text}
            </span>{" "}
          </span>
        ))}
      </p>
      {player.available && (
        <div className="mt-3 flex flex-col items-center gap-1">
          <PlayButton playing={player.playing} onClick={player.toggle} />
          <span className="text-sm font-bold">{player.playing ? "Listening…" : "Tap to listen"}</span>
        </div>
      )}
      <p lang="ur" dir="rtl" className="urdu-text mt-5 text-center text-xl sm:text-2xl">
        {ayah.urdu}
      </p>
      <p className="mt-3 text-center text-base leading-relaxed text-[#0b1026]/75">&ldquo;{ayah.english}&rdquo;</p>
      <p className="mt-5 border-t border-[#0b1026]/10 pt-3 text-center text-xs text-[#0b1026]/60">
        <span className="font-bold text-[#7a5a14]">Quran {ayah.key}</span> · Recited by {credits.reciter} · Urdu:{" "}
        {credits.ur} · English: {credits.en} · Quran Foundation
      </p>
    </>
  );
}

function ListenHadith({ hadith, headingRef }: { hadith: KidsHadith; headingRef: HeadingRef }) {
  return (
    <>
      <CardTitle icon={<BooksIcon weight="fill" className="size-5" aria-hidden />} en="Hadith" ur="حدیث" headingRef={headingRef} />
      <p lang="ar" dir="rtl" translate="no" className="classical-text mt-4 text-xl">
        {hadith.arabic}
      </p>
      {hadith.urdu && (
        <p lang="ur" dir="rtl" className="urdu-text mt-4 text-xl">
          {hadith.urdu}
        </p>
      )}
      <p className="mt-3 text-base leading-relaxed text-[#0b1026]/75">{hadith.english}</p>
      <p className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#0b1026]/10 pt-3 text-xs text-[#0b1026]/60">
        <span className="font-bold text-[#7a5a14]">
          {hadith.collection} {hadith.number}
        </span>
        <a
          href={hadith.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-1 font-semibold underline-offset-4 hover:underline"
        >
          sunnah.com <ArrowSquareOutIcon aria-hidden />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </p>
    </>
  );
}

function Words({ ayah, headingRef }: { ayah: KidsAyah; headingRef: HeadingRef }) {
  const player = useAyahPlayer(ayah.audio);
  const [chosen, setChosen] = useState<number | null>(null);
  const word = ayah.words.find((w) => w.position === chosen);

  function choose(position: number) {
    setChosen(position);
    player.playWord(position);
  }

  return (
    <>
      <CardTitle icon={<SpeakerHighIcon weight="fill" className="size-5" aria-hidden />} en="Words" ur="الفاظ" headingRef={headingRef} />
      <p className="mt-3 text-center font-bold">
        Tap a word to hear it
        <span lang="ur" dir="rtl" className="urdu-text block font-normal">
          کسی لفظ کو چھوئیں اور سنیں
        </span>
      </p>
      <div dir="rtl" className="mt-4 flex flex-wrap justify-center gap-3">
        {ayah.words.map((w) => (
          <button
            key={w.position}
            type="button"
            onClick={() => choose(w.position)}
            aria-pressed={chosen === w.position}
            className={`clay clay-press min-h-14 px-4 [border-radius:18px] ${chosen === w.position ? "[--clay:#f5c451]" : "[--clay:#fff4dc]"}`}
          >
            <span lang="ar" translate="no" className="quran-text block text-xl leading-[1.9]">
              {w.text}
            </span>
          </button>
        ))}
      </div>
      <div className="mt-5 min-h-36 rounded-[24px] bg-[#0b1026]/5 p-4 text-center" aria-live="polite">
        {word ? (
          <>
            <p lang="ar" dir="rtl" translate="no" className="quran-text text-3xl">
              {word.text}
            </p>
            <p lang="ur" dir="rtl" className="urdu-text text-2xl">
              {word.ur}
            </p>
            <p className="text-base font-semibold text-[#0b1026]/75">{word.en}</p>
          </>
        ) : (
          <p className="pt-8 text-sm text-[#0b1026]/60">The meaning shows here.</p>
        )}
      </div>
      <p className="mt-3 text-center text-xs text-[#0b1026]/60">Word meanings: Quran Foundation · Quran {ayah.key}</p>
    </>
  );
}

/** One quiz question. A wrong answer gets "Try again"; after two, the answer is shown. No timers, no scores. */
function Quiz({ quiz, onSolved, headingRef }: { quiz: KidsQuiz; onSolved: () => void; headingRef: HeadingRef }) {
  const [wrong, setWrong] = useState<string[]>([]);
  const [right, setRight] = useState(false);
  const answer = quiz.kind === "complete" ? String(quiz.missing) : quiz.answer;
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

  const stateOf = (id: string) =>
    id === answer && finished ? "right" : wrong.includes(id) ? "wrong" : undefined;

  return (
    <>
      <CardTitle icon={<PuzzlePieceIcon weight="fill" className="size-5" aria-hidden />} en="Remember" ur="یاد کریں" headingRef={headingRef} />
      {quiz.kind === "complete" ? (
        <CompleteQuestion quiz={quiz} finished={finished} stateOf={stateOf} pick={pick} />
      ) : (
        <IslandQuestion quiz={quiz} stateOf={stateOf} pick={pick} />
      )}
      <p className="mt-5 min-h-14 text-center text-lg font-extrabold" aria-live="polite">
        {right && (
          <>
            Correct! <span lang="ur" className="urdu-text font-normal">شاباش!</span>
          </>
        )}
        {!right && wrong.length === 1 && (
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
    </>
  );
}

type Pick = { stateOf: (id: string) => "right" | "wrong" | undefined; pick: (id: string) => void };

function CompleteQuestion({
  quiz,
  finished,
  stateOf,
  pick,
}: Pick & { quiz: Extract<KidsQuiz, { kind: "complete" }>; finished: boolean }) {
  return (
    <>
      <p className="mt-3 text-center font-bold">
        Which word is missing?
        <span lang="ur" dir="rtl" className="urdu-text block font-normal">
          کون سا لفظ غائب ہے؟
        </span>
      </p>
      <p lang="ar" dir="rtl" translate="no" className="quran-text mt-3 text-center text-2xl">
        {quiz.words.map((w) =>
          w.position === quiz.missing && !finished ? (
            <span key={w.position}>
              <span className="inline-block min-w-20 rounded-lg border-b-4 border-dashed border-[#c98b2a] align-middle" aria-label="missing word">
                &nbsp;
              </span>{" "}
            </span>
          ) : (
            <span key={w.position} className={w.position === quiz.missing ? "text-[#2f8f5b]" : undefined}>
              {w.text}{" "}
            </span>
          ),
        )}
      </p>
      <div dir="rtl" className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {quiz.options.map((option) => (
          <button
            key={option.position}
            type="button"
            onClick={() => pick(String(option.position))}
            data-state={stateOf(String(option.position))}
            className="brutal min-h-16 px-4"
          >
            <span lang="ar" translate="no" className="quran-text block text-2xl leading-[1.9]">
              {option.text}
            </span>
          </button>
        ))}
      </div>
      <p className="mt-2 text-center text-xs text-[#0b1026]/60">Quran {quiz.key}</p>
    </>
  );
}

function IslandQuestion({ quiz, stateOf, pick }: Pick & { quiz: Extract<KidsQuiz, { kind: "which-island" }> }) {
  const player = useAyahPlayer(quiz.audio);
  return (
    <>
      <p className="mt-3 text-center font-bold">
        Listen. Which island is this ayah from?
        <span lang="ur" dir="rtl" className="urdu-text block font-normal">
          سنیں: یہ آیت کس جزیرے کی ہے؟
        </span>
      </p>
      <div className="mt-3 flex justify-center">
        <PlayButton playing={player.playing} onClick={player.toggle} size="md" />
      </div>
      <div className="mt-4 grid grid-cols-1 gap-3">
        {quiz.options.map((option: IslandChoice) => (
          <button
            key={option.id}
            type="button"
            onClick={() => pick(option.id)}
            data-state={stateOf(option.id)}
            className="brutal flex min-h-16 items-center gap-3 px-3 text-left"
          >
            <Landmark kind={option.landmark} hue={option.hue} className="size-14 shrink-0" />
            <span className="leading-tight">
              {option.en}
              <span lang="ur" dir="rtl" className="urdu-text block text-base font-normal leading-[2]">
                {option.ur}
              </span>
            </span>
          </button>
        ))}
      </div>
    </>
  );
}

function Reward({ island, next, headingRef }: { island: Island; next: NextIsland; headingRef: HeadingRef }) {
  // Finishing the cards lights this island on the map (saved on this device only).
  useEffect(() => {
    markIslandDone(island.id);
  }, [island.id]);

  return (
    <div className="text-center">
      <svg viewBox="0 0 120 120" className="kw-star-fly mx-auto size-32 drop-shadow-[0_12px_24px_rgba(201,139,42,0.45)]" aria-hidden>
        <defs>
          <radialGradient id="reward-star" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#fff6c8" />
            <stop offset="0.5" stopColor="#f5c451" />
            <stop offset="1" stopColor="#c98b2a" />
          </radialGradient>
        </defs>
        <path
          d="M60 8l14.7 31.6 34.6 4.1-25.6 23.6 6.8 34.2L60 84.4 29.5 101.5l6.8-34.2L10.7 43.7l34.6-4.1Z"
          fill="url(#reward-star)"
          stroke="#fff4dc"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      </svg>
      <h2 ref={headingRef} tabIndex={-1} className="mt-4 font-display-tight text-4xl font-semibold outline-none">
        Noor collected!
      </h2>
      <p lang="ur" dir="rtl" className="urdu-text mt-1 text-3xl text-[#7a5a14]">
        نور مل گیا!
      </p>
      <p className="mt-2 text-base text-[#0b1026]/75">{island.en} now shines on your map.</p>
      <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link href="/kids" className="clay clay-press inline-flex min-h-14 items-center gap-2 px-6 font-bold [--clay:#fff4dc]">
          <ArrowLeftIcon weight="bold" className="size-5" aria-hidden />
          Back to the map
        </Link>
        {next && (
          <Link
            href={`/kids/${next.id}`}
            className="clay clay-press inline-flex min-h-14 items-center gap-3 px-6 font-bold [--clay:#f5c451]"
          >
            <span className="text-left leading-tight">
              Next island
              <span className="block text-xs font-semibold">{next.en}</span>
            </span>
            <ArrowRightIcon weight="bold" className="size-5" aria-hidden />
          </Link>
        )}
      </div>
    </div>
  );
}
