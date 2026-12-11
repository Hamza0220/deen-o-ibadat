"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BookOpenTextIcon,
  LockSimpleIcon,
  PauseIcon,
  PlayIcon,
  PuzzlePieceIcon,
  QuestionIcon,
  SpeakerHighIcon,
  StarIcon,
  TextAaIcon,
  TranslateIcon,
} from "@phosphor-icons/react";
import type { CompleteQuiz, KidsAyah, LetterQuiz, NooraniWord, QiratAyah, StageContent } from "@/lib/kids/content";
import type { DhikrText, NextStepQuiz, Teaching, WhereQuiz } from "@/lib/kids/salah-content";
import { markStageDone, markTourSeen, readKidsProgress, serverKidsProgress, subscribeKidsProgress } from "@/lib/kids/progress";
import { isUnlocked, LETTER_VOICE, LETTERS, letterVoiceUrl, NOORANI, STAGES, type Stage } from "@/lib/kids/stages";
import { CardTitle, Feedback, SoundButton, useQuestion, type HeadingRef } from "./cardParts";
import type { GateCredits } from "./NoorGate";
import { ReciteCard } from "./QiratCards";
import { KidsTour, type TourStep } from "./KidsTour";
import { DhikrCard, NextStepQuestion, StepsCard, TeachingCard, WhereQuestion } from "./SalahCards";
import { useAyahPlayer, useClipPlayer } from "./useAyahPlayer";

/**
 * The cards inside a stage, one idea per card: each short ayah (listen to the recitation, listen to the Urdu
 * translation), then its words, one gentle question, and "Noor collected". The letters stage has the letters,
 * the Noorani letters in the reciter's voice, and a listening question. All religious text comes from the
 * source unchanged; only the interface words are ours.
 */

type Card =
  | { kind: "ayah"; ayah: KidsAyah; index: number; count: number }
  | { kind: "words"; ayah: KidsAyah }
  | { kind: "complete"; quiz: CompleteQuiz }
  | { kind: "letters"; noorani: NooraniWord[] }
  | { kind: "noorani"; words: NooraniWord[] }
  | { kind: "letter-quiz"; quiz: LetterQuiz }
  | { kind: "recite"; ayat: QiratAyah[] }
  | { kind: "teaching"; teaching: Teaching }
  | { kind: "steps"; dhikr: Partial<Record<string, DhikrText>> }
  | { kind: "next-step"; quiz: NextStepQuiz }
  | { kind: "dhikr"; d: DhikrText; index: number; count: number }
  | { kind: "where"; quiz: WhereQuiz; dhikr: DhikrText | undefined }
  | { kind: "reward" };

/** Cards that ask a question: Next waits until it is answered */
const QUESTIONS = new Set<Card["kind"]>(["complete", "letter-quiz", "next-step", "where"]);

export type NextStageInfo = { id: string; en: string; ur: string } | null;

function buildCards(stage: Stage, content: StageContent): Card[] {
  if (content.kind === "qirat") {
    return [
      ...(content.ayat.length ? [{ kind: "recite", ayat: content.ayat } as const] : []),
      ...(content.quiz ? [{ kind: "complete", quiz: content.quiz } as const] : []),
      { kind: "reward" },
    ];
  }
  if (content.kind === "salah-steps") {
    return [
      ...(content.teaching ? [{ kind: "teaching", teaching: content.teaching } as const] : []),
      { kind: "steps", dhikr: content.dhikr },
      { kind: "next-step", quiz: content.quiz },
      { kind: "reward" },
    ];
  }
  if (content.kind === "salah-words") {
    return [
      ...content.dhikr.map((d, index): Card => ({ kind: "dhikr", d, index, count: content.dhikr.length })),
      ...(content.quiz ? [{ kind: "where", quiz: content.quiz, dhikr: content.dhikr.find((d) => d.id === content.quiz?.dhikr) } as const] : []),
      { kind: "reward" },
    ];
  }
  if (content.kind === "letters") {
    return [
      { kind: "letters", noorani: content.noorani },
      ...(content.noorani.length ? [{ kind: "noorani", words: content.noorani } as const] : []),
      ...(content.quiz ? [{ kind: "letter-quiz", quiz: content.quiz } as const] : []),
      { kind: "reward" },
    ];
  }
  const practice = content.ayat.find((a) => a.key === stage.practice);
  return [
    ...content.ayat.map((ayah, index): Card => ({ kind: "ayah", ayah, index, count: content.ayat.length })),
    ...(practice ? [{ kind: "words", ayah: practice } as const] : []),
    ...(content.quiz ? [{ kind: "complete", quiz: content.quiz } as const] : []),
    { kind: "reward" },
  ];
}

/** The guided tour of a stage, shown the first time a child opens one (interface words, written by us) */
const STAGE_TOUR: TourStep[] = [
  {
    target: "dots",
    en: "Each stage has a few cards. These dots show where you are.",
    ur: "ہر مرحلے میں چند کارڈ ہیں۔ یہ نقطے بتاتے ہیں کہ آپ کہاں ہیں۔",
  },
  {
    target: "listen",
    en: "Tap Listen to hear the Qari recite. The words light up as he reads.",
    ur: "قاری کی تلاوت سننے کے لیے یہ بٹن دبائیں۔ پڑھتے ہوئے الفاظ چمکتے ہیں۔",
  },
  {
    target: "translate",
    en: "Tap Translation to hear what it means in Urdu.",
    ur: "اردو میں مطلب سننے کے لیے یہ بٹن دبائیں۔",
  },
  {
    target: "next",
    en: "Tap Next for the next card. When a card asks a question, answer it first.",
    ur: "اگلے کارڈ کے لیے آگے دبائیں۔ اگر کارڈ میں سوال ہو تو پہلے جواب دیں۔",
  },
  {
    target: "map",
    en: "Tap Map to go back to your journey any time.",
    ur: "نقشہ دبا کر کسی بھی وقت اپنے سفر پر واپس جائیں۔",
  },
];

export function LessonCards({
  stage,
  content,
  next,
  credits,
}: {
  stage: Stage;
  content: StageContent;
  next: NextStageInfo;
  credits: GateCredits;
}) {
  const progress = useSyncExternalStore(subscribeKidsProgress, readKidsProgress, serverKidsProgress);
  const cards = buildCards(stage, content);
  const [step, setStep] = useState(0);
  const [solved, setSolved] = useState<number[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const card = cards[step];
  const isQuestion = QUESTIONS.has(card.kind);
  const canGoOn = !isQuestion || solved.includes(step);
  // The tour opens by itself only the first time on this device, and again when the child asks for it.
  const [tourAsked, setTourAsked] = useState(false);
  const [tourShowing, setTourShowing] = useState(false);
  const showTour = () => {
    setTourShowing(true);
    markTourSeen("stage");
  };
  const closeTour = () => {
    setTourAsked(false);
    setTourShowing(false);
  };

  // Moving to a new card puts keyboard and screen-reader focus on its heading.
  useEffect(() => {
    if (step > 0) heading.current?.focus();
  }, [step]);

  if (!progress) return <div className="kw-card mt-6 h-72 animate-pulse opacity-50" aria-hidden />;

  if (!isUnlocked(stage, new Set(progress.done))) {
    const before = STAGES[stage.number - 2];
    return (
      <div className="kw-card mt-6 p-6 text-center">
        <LockSimpleIcon weight="duotone" className="mx-auto size-14 text-[#7a5a14]" aria-hidden />
        <p className="mt-2 text-lg font-extrabold">This stage is still locked</p>
        <p lang="ur" className="urdu-text text-xl">
          یہ مرحلہ ابھی بند ہے
        </p>
        <p className="mt-1 text-[#0b1026]/75">
          Finish stage {before.number}, {before.en}, first.
        </p>
        <Link
          href={`/kids/${before.id}`}
          className="clay clay-press mt-4 inline-flex min-h-14 items-center gap-2 px-6 font-bold [--clay:#f5c451]"
        >
          Go to stage {before.number}
          <ArrowRightIcon weight="bold" className="size-5" aria-hidden />
        </Link>
      </div>
    );
  }

  const empty =
    ((content.kind === "ayat" || content.kind === "qirat") && content.ayat.length === 0) ||
    (content.kind === "salah-words" && content.dhikr.length === 0);
  if (empty) {
    return (
      <div className="kw-card mt-6 p-6 text-center">
        <p className="font-bold">This stage could not load right now. Please try again in a little while.</p>
        <p lang="ur" className="urdu-text mt-1">
          یہ مرحلہ ابھی نہیں کھل سکا۔ تھوڑی دیر بعد دوبارہ کوشش کریں۔
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6">
      <div className="flex items-center justify-center gap-3">
      <ol
        data-tour="dots"
        className="flex flex-wrap items-center justify-center gap-2 rounded-full p-1"
        aria-label={`Card ${step + 1} of ${cards.length}`}
      >
        {cards.map((c, i) => (
          <li
            key={i}
            aria-hidden
            className={`h-2.5 rounded-full transition-all duration-300 ${i === step ? "w-8 bg-[#f5c451]" : i < step ? "w-2.5 bg-[#f5c451]/70" : "w-2.5 bg-white/30"}`}
          />
        ))}
      </ol>
        <button
          type="button"
          onClick={() => setTourAsked(true)}
          aria-label="How does this stage work?"
          className="grid size-11 shrink-0 place-items-center rounded-full text-[#fff8e6] ring-1 ring-white/30 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#f5c451]"
        >
          <QuestionIcon weight="bold" className="size-5" aria-hidden />
        </button>
      </div>

      <section key={step} className="kw-card kw-rise mt-4 p-5 sm:p-8">
        {card.kind === "ayah" && (
          <AyahCard ayah={card.ayah} index={card.index} count={card.count} credits={credits} headingRef={heading} />
        )}
        {card.kind === "words" && <WordsCard ayah={card.ayah} headingRef={heading} />}
        {card.kind === "complete" && (
          <CompleteQuestion quiz={card.quiz} headingRef={heading} onSolved={() => setSolved((s) => [...s, step])} />
        )}
        {card.kind === "letters" && <LettersCard noorani={card.noorani} credits={credits} headingRef={heading} />}
        {card.kind === "noorani" && <NooraniCard words={card.words} credits={credits} headingRef={heading} />}
        {card.kind === "letter-quiz" && (
          <LetterQuestion quiz={card.quiz} headingRef={heading} onSolved={() => setSolved((s) => [...s, step])} />
        )}
        {card.kind === "recite" && <ReciteCard ayat={card.ayat} credits={credits} headingRef={heading} />}
        {card.kind === "teaching" && <TeachingCard teaching={card.teaching} headingRef={heading} />}
        {card.kind === "steps" && <StepsCard dhikr={card.dhikr} headingRef={heading} />}
        {card.kind === "next-step" && (
          <NextStepQuestion quiz={card.quiz} headingRef={heading} onSolved={() => setSolved((s) => [...s, step])} />
        )}
        {card.kind === "dhikr" && <DhikrCard d={card.d} index={card.index} count={card.count} headingRef={heading} />}
        {card.kind === "where" && (
          <WhereQuestion quiz={card.quiz} dhikr={card.dhikr} headingRef={heading} onSolved={() => setSolved((s) => [...s, step])} />
        )}
        {card.kind === "reward" && <Reward stage={stage} next={next} headingRef={heading} />}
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
            <span className="leading-tight">
              Back
              <span lang="ur" className="urdu-text block text-sm font-normal leading-[1.9]">
                پیچھے
              </span>
            </span>
          </button>
          <button
            type="button"
            data-tour="next"
            onClick={() => setStep((s) => Math.min(cards.length - 1, s + 1))}
            disabled={!canGoOn}
            className="clay clay-press inline-flex min-h-14 items-center gap-3 px-6 font-bold [--clay:#f5c451] disabled:pointer-events-none disabled:opacity-40"
          >
            <span className="text-left leading-tight">
              Next
              <span lang="ur" className="urdu-text block text-sm font-normal leading-[1.9]">
                آگے
              </span>
            </span>
            <ArrowRightIcon weight="bold" className="size-5" aria-hidden />
          </button>
        </nav>
      )}

      <KidsTour
        steps={STAGE_TOUR}
        open={tourAsked || tourShowing || (step === 0 && !progress.tours.includes("stage"))}
        onShown={showTour}
        onClose={closeTour}
      />
    </div>
  );
}

function AyahCard({
  ayah,
  index,
  count,
  credits,
  headingRef,
}: {
  ayah: KidsAyah;
  index: number;
  count: number;
  credits: GateCredits;
  headingRef: HeadingRef;
}) {
  const recitation = useAyahPlayer(ayah.audio);
  const voice = useClipPlayer();
  const voicePlaying = voice.playingId === ayah.key;
  return (
    <>
      <CardTitle
        icon={<BookOpenTextIcon weight="fill" className="size-5" aria-hidden />}
        en={count > 1 ? `Ayah ${index + 1} of ${count}` : "Ayah"}
        ur="آیت"
        headingRef={headingRef}
      />
      <p lang="ar" dir="rtl" translate="no" className="quran-text mt-4 text-center text-2xl sm:text-3xl">
        {ayah.words.map((word) => (
          <span key={word.position}>
            <span className="kw-word" data-active={recitation.activeWord === word.position ? "" : undefined}>
              {word.text}
            </span>{" "}
          </span>
        ))}
      </p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        {recitation.available && (
          <SoundButton
            playing={recitation.playing}
            onClick={() => {
              voice.stop();
              recitation.toggle();
            }}
            icon={<PlayIcon weight="fill" className="size-6 translate-x-0.5" aria-hidden />}
            en="Listen"
            ur="تلاوت سنیں"
            hue="#3cc6b4"
            tour="listen"
          />
        )}
        <SoundButton
          tour="translate"
          playing={voicePlaying}
          onClick={() => {
            recitation.stop();
            voice.toggle(ayah.key, ayah.urduAudio);
          }}
          icon={<TranslateIcon weight="bold" className="size-6" aria-hidden />}
          en="Translation"
          ur="ترجمہ سنیں"
          hue="#f39bb0"
        />
      </div>
      <p lang="ur" dir="rtl" className="urdu-text mt-5 text-center text-xl sm:text-2xl">
        {ayah.urdu}
      </p>
      <p className="mt-2 text-center text-base leading-relaxed text-[#0b1026]/75">&ldquo;{ayah.english}&rdquo;</p>
      <p className="mt-5 border-t border-[#0b1026]/10 pt-3 text-center text-xs leading-relaxed text-[#0b1026]/60">
        <span className="font-bold text-[#7a5a14]">Quran {ayah.key}</span> · Recited by {credits.reciter} · Urdu text:{" "}
        {credits.ur} · Urdu voice: {credits.urduVoice} (everyayah.com) · English: {credits.en} · Quran Foundation
      </p>
    </>
  );
}

function WordsCard({ ayah, headingRef }: { ayah: KidsAyah; headingRef: HeadingRef }) {
  const player = useAyahPlayer(ayah.audio);
  const [chosen, setChosen] = useState<number | null>(null);
  const word = ayah.words.find((w) => w.position === chosen);

  return (
    <>
      <CardTitle icon={<SpeakerHighIcon weight="fill" className="size-5" aria-hidden />} en="Words" ur="الفاظ" headingRef={headingRef} />
      <p className="mt-3 text-center font-bold">
        Tap a word to hear it
        <span lang="ur" className="urdu-text block font-normal">
          کسی لفظ کو چھوئیں اور سنیں
        </span>
      </p>
      <div dir="rtl" className="mt-4 flex flex-wrap justify-center gap-3">
        {ayah.words.map((w) => (
          <button
            key={w.position}
            type="button"
            onClick={() => {
              setChosen(w.position);
              player.playWord(w.position);
            }}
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
          <p className="pt-8 text-sm text-[#0b1026]/60">
            The meaning shows here · <span lang="ur">مطلب یہاں نظر آئے گا</span>
          </p>
        )}
      </div>
      <p className="mt-3 text-center text-xs text-[#0b1026]/60">Word meanings: Quran Foundation · Quran {ayah.key}</p>
    </>
  );
}

/**
 * The 29 letters. Tapping one shows its name and, when a person's recording is in place (LETTER_VOICE), says it.
 * A Noorani letter can also be heard as the Qari reads it at the start of a surah: the shortest opening that
 * contains it (ص, ق and ن are whole openings on their own). Human voices only, never text-to-speech.
 */
function LettersCard({ noorani, credits, headingRef }: { noorani: NooraniWord[]; credits: GateCredits; headingRef: HeadingRef }) {
  const [chosen, setChosen] = useState<string | null>(null);
  const clip = useClipPlayer();
  const index = LETTERS.findIndex((l) => l.char === chosen);
  const letter = index >= 0 ? LETTERS[index] : undefined;
  const inQuran = letter
    ? noorani
        .filter((w) => w.audio?.timings[0] && w.letters.includes(letter.char))
        .sort((a, b) => a.letters.length - b.letters.length)[0]
    : undefined;

  function choose(char: string, at: number) {
    setChosen(char);
    if (LETTER_VOICE) clip.play(`name-${char}`, letterVoiceUrl(at));
    else clip.stop();
  }

  function playQuran(word: NooraniWord) {
    const timing = word.audio?.timings[0];
    if (word.audio && timing) clip.toggle(`quran-${word.key}`, word.audio.url, timing[1], timing[2]);
  }

  return (
    <>
      <CardTitle icon={<TextAaIcon weight="bold" className="size-5" aria-hidden />} en="Letters" ur="حروف" headingRef={headingRef} />
      <p className="mt-3 text-center font-bold">
        {LETTER_VOICE ? "Tap a letter to hear its name" : "Tap a letter to see its name"}
        <span lang="ur" className="urdu-text block font-normal">
          {LETTER_VOICE ? "کسی حرف کو چھوئیں اور اس کا نام سنیں" : "کسی حرف کو چھوئیں اور اس کا نام دیکھیں"}
        </span>
      </p>
      <div className="mt-4 min-h-32 rounded-[24px] bg-[#0b1026]/5 p-3 text-center" aria-live="polite">
        {letter ? (
          <div className="flex flex-col items-center gap-3">
            <div className="flex items-center justify-center gap-5">
              <span lang="ar" translate="no" className="quran-text text-6xl leading-[1.6]">
                {letter.char}
              </span>
              <span className="text-left">
                <span lang="ur" className="urdu-text block text-3xl leading-[1.9]">
                  {letter.ur}
                </span>
                <span className="block font-bold">{letter.en}</span>
                {NOORANI.has(letter.char) && (
                  <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#f5c451] px-2 py-0.5 text-xs font-extrabold">
                    <StarIcon weight="fill" aria-hidden /> Noorani letter
                  </span>
                )}
              </span>
            </div>
            <div className="flex w-full flex-wrap justify-center gap-2">
              {LETTER_VOICE && (
                <button
                  type="button"
                  onClick={() => clip.toggle(`name-${letter.char}`, letterVoiceUrl(index))}
                  aria-pressed={clip.playingId === `name-${letter.char}`}
                  className={`clay clay-press inline-flex min-h-12 items-center gap-2 px-4 text-sm font-extrabold [border-radius:16px] ${clip.playingId === `name-${letter.char}` ? "[--clay:#3cc6b4]" : "[--clay:#fff4dc]"}`}
                >
                  <SpeakerHighIcon weight="fill" className="size-5" aria-hidden />
                  Say the name again
                </button>
              )}
              {inQuran && (
                <button
                  type="button"
                  onClick={() => playQuran(inQuran)}
                  aria-pressed={clip.playingId === `quran-${inQuran.key}`}
                  aria-label={`Hear ${letter.en} as the Qari reads it, Quran ${inQuran.key}`}
                  className={`clay clay-press inline-flex min-h-12 items-center gap-2 px-4 text-sm font-extrabold [border-radius:16px] ${clip.playingId === `quran-${inQuran.key}` ? "[--clay:#3cc6b4]" : "[--clay:#ffe9b0]"}`}
                >
                  <SpeakerHighIcon weight="fill" className="size-5" aria-hidden />
                  <span>
                    Hear it in the Quran{" "}
                    <span lang="ar" dir="rtl" translate="no" className="quran-text text-lg">
                      {inQuran.text}
                    </span>
                  </span>
                </button>
              )}
            </div>
            {inQuran && (
              <p className="text-[11px] font-bold text-[#0b1026]/60">
                Quran {inQuran.key} · recited by {credits.reciter}
              </p>
            )}
          </div>
        ) : (
          <p className="pt-10 text-sm text-[#0b1026]/60">
            The name shows here · <span lang="ur">نام یہاں نظر آئے گا</span>
          </p>
        )}
      </div>
      <div dir="rtl" className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-6">
        {LETTERS.map((l, i) => (
          <button
            key={l.char}
            type="button"
            onClick={() => choose(l.char, i)}
            aria-pressed={chosen === l.char}
            aria-label={l.en}
            className={`clay clay-press relative grid aspect-square min-h-14 place-items-center [border-radius:16px] ${chosen === l.char ? "[--clay:#f5c451]" : NOORANI.has(l.char) ? "[--clay:#ffe9b0]" : "[--clay:#fff4dc]"}`}
          >
            <span lang="ar" translate="no" className="quran-text text-3xl leading-none">
              {l.char}
            </span>
            {NOORANI.has(l.char) && (
              <StarIcon weight="fill" className="absolute right-1 top-1 size-3 text-[#c98b2a]" aria-hidden />
            )}
          </button>
        ))}
      </div>
      <p className="mt-3 text-center text-xs text-[#0b1026]/60">
        <StarIcon weight="fill" className="inline size-3 text-[#c98b2a]" aria-hidden /> Noorani letters: tap one to hear
        how the Qari reads it in the Quran.
        {LETTER_VOICE && (
          <>
            {" "}
            Letter names read by {LETTER_VOICE.by} ({LETTER_VOICE.licence}, via Wikimedia Commons).
          </>
        )}
      </p>
    </>
  );
}

function NooraniCard({ words, credits, headingRef }: { words: NooraniWord[]; credits: GateCredits; headingRef: HeadingRef }) {
  const clip = useClipPlayer();
  return (
    <>
      <CardTitle icon={<StarIcon weight="fill" className="size-5" aria-hidden />} en="Noorani letters" ur="نورانی حروف" headingRef={headingRef} />
      <p className="mt-3 text-center font-bold">
        Some surahs begin with letters. Tap to hear how the Qari reads them.
        <span lang="ur" className="urdu-text block font-normal">
          کچھ سورتیں حروف سے شروع ہوتی ہیں۔ چھوئیں اور سنیں قاری صاحب انہیں کیسے پڑھتے ہیں
        </span>
      </p>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {words.map((w) => {
          const timing = w.audio?.timings[0];
          const playing = clip.playingId === w.key;
          return (
            <button
              key={w.key}
              type="button"
              disabled={!w.audio || !timing}
              onClick={() => w.audio && timing && clip.toggle(w.key, w.audio.url, timing[1], timing[2])}
              aria-pressed={playing}
              aria-label={`Opening letters of Quran ${w.key}`}
              className={`clay clay-press flex min-h-24 flex-col items-center justify-center px-2 py-2 [border-radius:20px] ${playing ? "[--clay:#3cc6b4]" : "[--clay:#fff4dc]"}`}
            >
              <span lang="ar" dir="rtl" translate="no" className="quran-text text-3xl leading-[1.7]">
                {w.text}
              </span>
              <span lang="ar" dir="rtl" className="quran-text text-base leading-[1.6] text-[#7a5a14]" aria-hidden>
                {w.letters.join(" · ")}
              </span>
              <span className="text-[11px] font-bold text-[#0b1026]/60">Quran {w.key}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-center text-xs text-[#0b1026]/60">Recited by {credits.reciter} · Quran Foundation</p>
    </>
  );
}

function CompleteQuestion({ quiz, onSolved, headingRef }: { quiz: CompleteQuiz; onSolved: () => void; headingRef: HeadingRef }) {
  const q = useQuestion(String(quiz.missing), onSolved);
  return (
    <>
      <CardTitle icon={<PuzzlePieceIcon weight="fill" className="size-5" aria-hidden />} en="Remember" ur="یاد کریں" headingRef={headingRef} />
      <p className="mt-3 text-center font-bold">
        Which word is missing?
        <span lang="ur" className="urdu-text block font-normal">
          کون سا لفظ غائب ہے؟
        </span>
      </p>
      <p lang="ar" dir="rtl" translate="no" className="quran-text mt-3 text-center text-2xl">
        {quiz.words.map((w) =>
          w.position === quiz.missing && !q.finished ? (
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
            onClick={() => q.pick(String(option.position))}
            data-state={q.stateOf(String(option.position))}
            className="brutal min-h-16 px-4"
          >
            <span lang="ar" translate="no" className="quran-text block text-2xl leading-[1.9]">
              {option.text}
            </span>
          </button>
        ))}
      </div>
      <Feedback right={q.right} wrong={q.wrongCount} revealed={q.revealed} />
      <p className="text-center text-xs text-[#0b1026]/60">Quran {quiz.key}</p>
    </>
  );
}

function LetterQuestion({ quiz, onSolved, headingRef }: { quiz: LetterQuiz; onSolved: () => void; headingRef: HeadingRef }) {
  const q = useQuestion(quiz.answer, onSolved);
  const clip = useClipPlayer();
  const timing = quiz.audio.timings[0];
  const playing = clip.playingId === quiz.key;
  return (
    <>
      <CardTitle icon={<PuzzlePieceIcon weight="fill" className="size-5" aria-hidden />} en="Remember" ur="یاد کریں" headingRef={headingRef} />
      <p className="mt-3 text-center font-bold">
        Listen. Which letter did you hear?
        <span lang="ur" className="urdu-text block font-normal">
          سنیں: آپ نے کون سا حرف سنا؟
        </span>
      </p>
      <div className="mt-3 flex justify-center">
        <button
          type="button"
          onClick={() => clip.toggle(quiz.key, quiz.audio.url, timing[1], timing[2])}
          aria-label={playing ? "Stop" : "Play the letter"}
          className="clay clay-press grid size-20 place-items-center rounded-full [--clay:#3cc6b4]"
        >
          {playing ? (
            <PauseIcon weight="fill" className="size-8" aria-hidden />
          ) : (
            <PlayIcon weight="fill" className="size-8 translate-x-0.5" aria-hidden />
          )}
        </button>
      </div>
      <div dir="rtl" className="mt-4 grid grid-cols-3 gap-3">
        {quiz.options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => q.pick(option)}
            data-state={q.stateOf(option)}
            aria-label={LETTERS.find((l) => l.char === option)?.en ?? option}
            className="brutal min-h-20"
          >
            <span lang="ar" translate="no" className="quran-text block text-4xl leading-[1.6]">
              {option}
            </span>
          </button>
        ))}
      </div>
      <Feedback right={q.right} wrong={q.wrongCount} revealed={q.revealed} />
      {/* The citation waits until the answer is found: the Noorani card shows the same key under each letter. */}
      {(q.right || q.revealed) && <p className="text-center text-xs text-[#0b1026]/60">Quran {quiz.key}</p>}
    </>
  );
}

function Reward({ stage, next, headingRef }: { stage: Stage; next: NextStageInfo; headingRef: HeadingRef }) {
  // Finishing the cards lights this stage on the map and opens the next one (saved on this device only).
  useEffect(() => {
    markStageDone(stage.id);
  }, [stage.id]);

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
      <p lang="ur" className="urdu-text mt-1 text-3xl text-[#7a5a14]">
        نور مل گیا!
      </p>
      <p className="mt-2 text-base text-[#0b1026]/75">
        Stage {stage.number} is done{next ? ` and stage ${stage.number + 1} is open` : ""}.
      </p>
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
              Next stage
              <span className="block text-xs font-semibold">{next.en}</span>
            </span>
            <ArrowRightIcon weight="bold" className="size-5" aria-hidden />
          </Link>
        )}
      </div>
    </div>
  );
}
