"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowCounterClockwiseIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  EarIcon,
  MicrophoneIcon,
  PauseIcon,
  PlayIcon,
  SpeakerHighIcon,
  StarIcon,
  StopIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react";
import { wasInterrupted } from "@/components/tonight/audio";
import { cn } from "@/lib/cn";
import { markQaidaDone, readQaidaDone, serverQaidaDone, subscribeQaida } from "@/lib/kids/qaida-progress";
import { LETTER_VOICE, LETTERS, letterVoiceUrl } from "@/lib/kids/stages";
import type { QaidaItem, QaidaLesson } from "@/lib/qaida/lessons";
import { Siraj } from "./Siraj";

/**
 * Noorani Qaida in Noor World. Each word goes through three steps, like sitting with a teacher:
 *   1. Listen: in the letters lesson a person first says the letter's name ("Alif"), then the Qari reads a Quran
 *      word that begins with it. Real recordings only, never text-to-speech.
 *   2. Say it: the child reads it aloud; recording is optional and stays in this page's memory only.
 *   3. Compare: the same voices, then the child's own voice, one after the other.
 * "Start the tutor" goes through the lesson by itself, leaving a pause after each word to say it.
 * "Alif, Ba, Ta" says every letter's name in order, the way a teacher starts the Qaida.
 * Only gentle words here: a word is never "wrong", there is just "once more".
 */

type Phase = "idle" | "listen" | "turn" | "record" | "check";

const PAUSES = [2, 3, 5] as const;
/** The longest a recording runs before it stops by itself */
const RECORD_MS = 5000;
/** A breath between the letter's name and its word */
const NAME_GAP_MS = 700;
/** A shorter breath between letters when saying the whole alphabet */
const ALPHABET_GAP_MS = 350;

/** The recorded name of a letter item ("Alif"), when a person's recording is in place */
function nameUrl(item: QaidaItem | undefined): string | null {
  if (!LETTER_VOICE || !item?.letter) return null;
  const at = LETTERS.findIndex((l) => l.char === item.letter?.char);
  return at >= 0 ? letterVoiceUrl(at) : null;
}
const praise = [
  { en: "Well done!", ur: "شاباش!" },
  { en: "Masha'Allah!", ur: "ماشاءاللہ!" },
  { en: "Lovely reading!", ur: "بہت خوب!" },
];

const doneId = (lesson: QaidaLesson, item: QaidaItem) => `${lesson.id}:${item.id}`;

export function QaidaTutor({ lessons }: { lessons: QaidaLesson[] }) {
  const [lessonIndex, setLessonIndex] = useState(0);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [tutorOn, setTutorOn] = useState(false);
  const [pause, setPause] = useState<(typeof PAUSES)[number]>(3);
  const [countdown, setCountdown] = useState(0);
  const [recording, setRecording] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [cheer, setCheer] = useState<(typeof praise)[number] | null>(null);
  /** Which voice is speaking while listening: the letter's name, or the Qari's word */
  const [part, setPart] = useState<"name" | "word">("word");
  /** While saying the whole alphabet: the letter being said (index in LETTERS) */
  const [alphabetAt, setAlphabetAt] = useState<number | null>(null);
  const done = useSyncExternalStore(subscribeQaida, readQaidaDone, serverQaidaDone);

  const audio = useRef<HTMLAudioElement | null>(null);
  const timer = useRef<number | null>(null);
  const gap = useRef<number | null>(null);
  const cheerTimer = useRef<number | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const recordingUrl = useRef<string | null>(null);
  /** The tutor's on/off, read inside audio callbacks that outlive a render */
  const auto = useRef(false);

  const lesson = lessons[lessonIndex];
  const item = lesson.items[index];
  const learned = lesson.items.filter((i) => done.has(doneId(lesson, i))).length;
  const finished = learned === lesson.items.length;

  // Leaving the page stops the sound and the microphone, and frees the recording
  useEffect(
    () => () => {
      if (timer.current) window.clearInterval(timer.current);
      if (gap.current) window.clearTimeout(gap.current);
      if (cheerTimer.current) window.clearTimeout(cheerTimer.current);
      audio.current?.pause();
      if (recorder.current?.state === "recording") recorder.current.stop();
      if (recordingUrl.current) URL.revokeObjectURL(recordingUrl.current);
    },
    [],
  );

  function player(): HTMLAudioElement {
    audio.current ??= new Audio();
    return audio.current;
  }

  /** Clears the countdown and any breath between two recordings */
  function clearTimer() {
    if (timer.current) window.clearInterval(timer.current);
    if (gap.current) window.clearTimeout(gap.current);
    timer.current = null;
    gap.current = null;
    setCountdown(0);
  }

  /**
   * Plays `urls` one after another with a short breath between them, calling `onStep` as each one starts and
   * `onDone` after the last. stopAll() ends it, since it clears the player's `onended` and the breath.
   */
  function playSequence(urls: string[], gapMs: number, onStep: (step: number) => void, onDone: () => void) {
    const el = player();
    let step = 0;
    const next = () => {
      onStep(step);
      el.onended = () => {
        step += 1;
        if (step < urls.length) gap.current = window.setTimeout(next, gapMs);
        else {
          el.onended = null;
          onDone();
        }
      };
      el.src = urls[step];
      el.play().catch((error: unknown) => {
        // A new tap cutting in is not a failure; and a failed Compare keeps its buttons on screen
        if (!wasInterrupted(error)) setPhase((p) => (p === "listen" ? "idle" : p));
      });
    };
    next();
  }

  function forgetRecording() {
    if (recordingUrl.current) URL.revokeObjectURL(recordingUrl.current);
    recordingUrl.current = null;
    setRecording(null);
  }

  /** Stops whatever is happening: sound, countdown, microphone and the tutor */
  function stopAll() {
    auto.current = false;
    setTutorOn(false);
    setAlphabetAt(null);
    clearTimer();
    const el = audio.current;
    if (el) {
      el.onended = null;
      el.pause();
    }
    if (recorder.current?.state === "recording") recorder.current.stop();
  }

  /** Counts down `seconds`, then runs `then` */
  function countDown(seconds: number, then: () => void) {
    clearTimer();
    let left = seconds;
    setCountdown(left);
    timer.current = window.setInterval(() => {
      left -= 1;
      setCountdown(left);
      if (left <= 0) {
        clearTimer();
        then();
      }
    }, 1000);
  }

  /**
   * Step 1: for a letter, its name first ("Alif"), then the Qari reads the word that begins with it; otherwise just
   * the Qari's word. With the tutor on, the next one follows after a pause.
   */
  function listen(i: number) {
    const next = lesson.items[i];
    if (!next) return;
    setAlphabetAt(null);
    clearTimer();
    forgetRecording();
    setMessage("");
    setIndex(i);
    setPhase("listen");
    const el = player();
    el.onerror = () => {
      setPhase("idle");
      setMessage("The voice is shy right now. Check the internet and press Listen again.");
    };
    const name = nameUrl(next);
    playSequence(
      name ? [name, next.audio] : [next.audio],
      NAME_GAP_MS,
      (step) => setPart(name && step === 0 ? "name" : "word"),
      () => {
        setPhase("turn");
        if (!auto.current) return;
        countDown(pause, () => {
          if (!auto.current) return;
          if (i + 1 < lesson.items.length) listen(i + 1);
          else {
            auto.current = false;
            setTutorOn(false);
            setPhase("idle");
          }
        });
      },
    );
  }

  /** "Alif, Ba, Ta…": every letter's name in order, like a teacher starting the Qaida. Press again to stop. */
  function sayAlphabet() {
    if (alphabetAt !== null) {
      stopAll();
      setPhase("idle");
      return;
    }
    stopAll();
    forgetRecording();
    setMessage("");
    setPhase("listen");
    setPart("name");
    const el = player();
    el.onerror = () => {
      setAlphabetAt(null);
      setPhase("idle");
      setMessage("The voice is shy right now. Check the internet and try again.");
    };
    playSequence(
      LETTERS.map((_, at) => letterVoiceUrl(at)),
      ALPHABET_GAP_MS,
      (at) => {
        setAlphabetAt(at);
        // Follow along in the lesson when this letter has a card
        const card = lesson.items.findIndex((it) => it.letter?.char === LETTERS[at].char);
        if (card >= 0) setIndex(card);
      },
      () => {
        setAlphabetAt(null);
        setPhase("idle");
      },
    );
  }

  function toggleTutor() {
    if (tutorOn) {
      stopAll();
      setPhase("idle");
      return;
    }
    auto.current = true;
    setTutorOn(true);
    listen(index);
  }

  /** Step 2 (optional): record the child's own reading, kept only in memory */
  async function record() {
    if (phase === "record") {
      recorder.current?.stop();
      return;
    }
    stopAll();
    setMessage("");
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setMessage("This phone cannot record. That is fine: just say it out loud after the Qari!");
      return;
    }
    // The comparison plays by itself when the recording ends, with no tap; iPhones allow that only if this tap
    // has touched the player, so it is touched before the microphone is asked for.
    player().load();
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setMessage("The microphone is asleep. That is fine: just say it out loud after the Qari!");
      return;
    }
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(stream);
    rec.ondataavailable = (event) => chunks.push(event.data);
    rec.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      clearTimer();
      forgetRecording();
      const url = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType }));
      recordingUrl.current = url;
      setRecording(url);
      setPhase("check");
      compare(url);
    };
    recorder.current = rec;
    rec.start();
    setPhase("record");
    countDown(RECORD_MS / 1000, () => {
      if (rec.state === "recording") rec.stop();
    });
  }

  /** Step 3: the letter's name and the Qari (as in Listen), then the child's own voice */
  function compare(mine = recording) {
    if (!mine) return;
    clearTimer();
    player().onerror = null;
    const name = nameUrl(item);
    playSequence(name ? [name, item.audio, mine] : [item.audio, mine], NAME_GAP_MS, () => {}, () => {});
  }

  function markRight() {
    markQaidaDone(doneId(lesson, item));
    const pick = praise[Math.floor(Math.random() * praise.length)];
    setCheer(pick);
    if (cheerTimer.current) window.clearTimeout(cheerTimer.current);
    cheerTimer.current = window.setTimeout(() => setCheer(null), 1800);
    go(index + 1 < lesson.items.length ? index + 1 : index);
  }

  /** Moves to word `i` without playing it */
  function go(i: number) {
    stopAll();
    forgetRecording();
    setMessage("");
    setPhase("idle");
    setIndex(Math.max(0, Math.min(lesson.items.length - 1, i)));
  }

  function chooseLesson(i: number) {
    stopAll();
    forgetRecording();
    setMessage("");
    setCheer(null);
    setPhase("idle");
    setLessonIndex(i);
    // Start where this lesson was left: the first word not yet read
    const first = lessons[i].items.findIndex((w) => !done.has(doneId(lessons[i], w)));
    setIndex(first < 0 ? 0 : first);
  }

  const STEPS: { id: Phase[]; en: string; ur: string; Icon: typeof EarIcon }[] = [
    { id: ["listen"], en: "Listen", ur: "سنیں", Icon: EarIcon },
    { id: ["turn", "record"], en: "Say it", ur: "بولیں", Icon: MicrophoneIcon },
    { id: ["check"], en: "Compare", ur: "موازنہ", Icon: SpeakerHighIcon },
  ];

  const saying = alphabetAt !== null ? LETTERS[alphabetAt] : null;
  /** The big letter on the card: the one being said in "Alif, Ba, Ta", else this card's letter */
  const shownLetter = saying ?? item.letter;
  const hasNames = LETTER_VOICE !== null && lesson.items.some((it) => it.letter);

  const status = saying
    ? { en: `${saying.en}…`, ur: `${saying.ur}…` }
    : phase === "listen" && part === "name" && item.letter
      ? { en: `This letter is ${item.letter.en}`, ur: `یہ حرف ${item.letter.ur} ہے` }
      : phase === "listen"
      ? { en: item.letter ? `${item.letter.en}: now a Quran word` : "Listen to the Qari", ur: "اب قاری کو سنیں" }
      : phase === "turn"
        ? { en: `Now you say it${countdown > 0 ? ` · ${countdown}` : ""}`, ur: "اب آپ بولیں" }
        : phase === "record"
          ? { en: `Recording · ${countdown}`, ur: "ریکارڈ ہو رہا ہے" }
          : phase === "check"
            ? { en: "Hear the Qari, then you", ur: "پہلے قاری، پھر آپ" }
            : { en: "Press Listen to begin", ur: "سننے کے لیے بٹن دبائیں" };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      {/* Lessons: a swipeable row of clay buttons */}
      <nav aria-label="Lessons" className="-mx-3 -my-2 overflow-x-auto px-3 py-2 [scrollbar-width:none]">
        <ul className="flex snap-x gap-3">
          {lessons.map((l, i) => {
            const count = l.items.filter((w) => done.has(doneId(l, w))).length;
            const active = i === lessonIndex;
            return (
              <li key={l.id} className="snap-start">
                <button
                  type="button"
                  onClick={() => chooseLesson(i)}
                  aria-current={active ? "step" : undefined}
                  className="clay clay-press flex min-h-20 w-44 flex-col items-start justify-center gap-0.5 px-4 py-2 text-left [border-radius:24px]"
                  style={{ ["--clay" as string]: active ? "#ffd86b" : "#fff4dc" }}
                >
                  <span className="flex items-center gap-1 text-[0.7rem] font-extrabold uppercase tracking-wider text-[#7a5a14]">
                    Lesson {l.number}
                    <StarIcon weight="fill" className="size-3" aria-hidden />
                    {count}/{l.items.length}
                  </span>
                  <span lang="ur" className="urdu-text text-lg leading-[1.8]">
                    {l.ur}
                  </span>
                  <span className="text-xs font-bold leading-tight">{l.en}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* The tutor's card */}
      <section aria-label="Tutor" className="kw-card relative p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <Siraj className="kw-float w-10 shrink-0" gradientId="qaida-siraj" />
          <div className="min-w-0 flex-1 text-sm font-bold leading-snug text-[#3d2f72]">
            <p>{lesson.aboutEn}</p>
            <p lang="ur" className="urdu-text text-base font-normal leading-[1.9]">
              {lesson.aboutUr}
            </p>
          </div>
          <p className="shrink-0 rounded-full bg-[#f5c451]/40 px-3 py-1 text-sm font-extrabold tabular-nums">
            {index + 1} / {lesson.items.length}
          </p>
        </div>

        {/* What is being read */}
        <div
          className={cn(
            "mt-4 flex min-h-56 flex-col items-center justify-center rounded-[28px] px-3 py-4 text-center transition-colors duration-300",
            phase === "listen" ? "bg-[#ffe9a8]" : "bg-[#f6ecd0]",
          )}
        >
          {shownLetter && (
            <div className="mb-1 flex items-baseline gap-3">
              <span
                lang="ar"
                dir="rtl"
                translate="no"
                className={cn(
                  "quran-text text-8xl leading-[1.3] transition-transform duration-300",
                  part === "name" && phase === "listen" ? "scale-110 text-[#8a4a1a]" : "text-[#b8791a]",
                )}
              >
                {shownLetter.char}
              </span>
              <span className="text-left text-base font-extrabold">
                {shownLetter.en}
                <span lang="ur" className="urdu-text block text-lg font-normal leading-[1.8]">
                  {shownLetter.ur}
                </span>
              </span>
            </div>
          )}
          {!saying && (
            <>
          <p
            lang="ar"
            dir="rtl"
            translate="no"
            className={cn("quran-text leading-[1.8] text-[#0b1026]", item.letter ? "text-4xl" : "text-6xl")}
          >
            {item.text}
          </p>
          {item.transliteration && <p className="mt-1 text-base font-semibold italic text-[#3d2f72]">{item.transliteration}</p>}
          {(item.ur || item.en) && (
            <p className="mt-1 text-base text-[#0b1026]/85">
              <span lang="ur" className="urdu-text text-lg">
                {item.ur}
              </span>
              {item.ur && item.en && <span aria-hidden> · </span>}
              {item.en}
            </p>
          )}
          <p className="mt-2 text-xs font-semibold text-[#0b1026]/50">Quran {item.verseKey}</p>
            </>
          )}

          {cheer && (
            <p
              role="status"
              className="kw-rise mt-3 rounded-full bg-[#3cc6b4] px-5 py-1.5 text-lg font-extrabold text-[#0b1026]"
            >
              {cheer.en} <span lang="ur" className="urdu-text font-normal">{cheer.ur}</span>
            </p>
          )}
        </div>

        {/* Steps */}
        <ol className="mt-4 grid grid-cols-3 gap-2" aria-label="Steps">
          {STEPS.map(({ id, en, ur, Icon }, i) => {
            const active = id.includes(phase);
            return (
              <li
                key={en}
                className={cn(
                  "flex flex-col items-center gap-0.5 rounded-2xl px-1 py-2 text-center text-xs font-extrabold transition-all duration-300",
                  active ? "bg-[#f5c451] shadow-[0_6px_14px_-6px_rgba(184,134,11,0.8)]" : "bg-[#f6ecd0] text-[#0b1026]/60",
                )}
              >
                <Icon size={20} weight={active ? "fill" : "regular"} aria-hidden />
                <span>
                  {i + 1}. {en}
                </span>
                <span lang="ur" className="urdu-text text-sm font-normal leading-none">
                  {ur}
                </span>
              </li>
            );
          })}
        </ol>

        <p aria-live="polite" className="mt-3 min-h-12 text-center font-extrabold text-[#3d2f72]">
          {status.en}
          <span lang="ur" className="urdu-text block text-base font-normal leading-[1.9]">
            {status.ur}
          </span>
        </p>

        {/* Controls */}
        <div className="mt-2 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => go(index - 1)}
            disabled={index === 0}
            aria-label="Previous word"
            className="clay clay-press grid size-12 shrink-0 place-items-center [--clay:#fff4dc] [border-radius:999px] disabled:opacity-40"
          >
            <ArrowLeftIcon weight="bold" className="size-6" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => listen(index)}
            aria-label="Listen to the Qari"
            className="clay clay-press flex min-h-16 shrink-0 items-center gap-2 px-5 text-lg font-extrabold [--clay:#f5c451]"
          >
            <SpeakerHighIcon weight="fill" className="size-7" aria-hidden />
            <span>
              Listen
              <span lang="ur" className="urdu-text block text-base font-normal leading-[1.7]">
                سنیں
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={record}
            aria-label={phase === "record" ? "Stop recording" : "Record yourself"}
            aria-pressed={phase === "record"}
            className={cn(
              "clay clay-press grid size-16 shrink-0 place-items-center [border-radius:999px]",
              phase === "record" ? "animate-pulse [--clay:#f39bb0]" : "[--clay:#3cc6b4]",
            )}
          >
            {phase === "record" ? (
              <StopIcon weight="fill" className="size-7" aria-hidden />
            ) : (
              <MicrophoneIcon weight="fill" className="size-7" aria-hidden />
            )}
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            disabled={index === lesson.items.length - 1}
            aria-label="Next word"
            className="clay clay-press grid size-12 shrink-0 place-items-center [--clay:#fff4dc] [border-radius:999px] disabled:opacity-40"
          >
            <ArrowRightIcon weight="bold" className="size-6" aria-hidden />
          </button>
        </div>

        {(phase === "turn" || phase === "check") && (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {phase === "check" && recording && (
              <button
                type="button"
                onClick={() => compare()}
                className="clay clay-press flex min-h-12 items-center gap-1.5 px-4 text-sm font-extrabold [--clay:#fff4dc] [border-radius:999px]"
              >
                <PlayIcon weight="fill" className="size-4" aria-hidden /> Hear both
              </button>
            )}
            <button
              type="button"
              onClick={() => listen(index)}
              className="clay clay-press flex min-h-12 items-center gap-1.5 px-4 text-sm font-extrabold [--clay:#fff4dc] [border-radius:999px]"
            >
              <ArrowCounterClockwiseIcon weight="bold" className="size-4" aria-hidden /> Once more
              <span lang="ur" className="urdu-text font-normal">
                دوبارہ
              </span>
            </button>
            <button
              type="button"
              onClick={markRight}
              className="clay clay-press flex min-h-12 items-center gap-1.5 px-5 text-sm font-extrabold [--clay:#8fe0cf] [border-radius:999px]"
            >
              <CheckIcon weight="bold" className="size-4" aria-hidden /> I said it!
              <span lang="ur" className="urdu-text font-normal">
                میں نے پڑھ لیا
              </span>
            </button>
          </div>
        )}

        {message && (
          <p role="alert" className="mt-3 text-center text-sm font-bold text-[#8a4a1a]">
            {message}
          </p>
        )}

        {/* The tutor mode: goes through the lesson by itself */}
        <div className="mt-5 flex flex-col items-center gap-3 border-t border-[#0b1026]/10 pt-4">
          {hasNames && (
            <button
              type="button"
              onClick={sayAlphabet}
              aria-pressed={saying !== null}
              className="clay clay-press flex min-h-14 w-full items-center justify-center gap-2 px-5 text-base font-extrabold [--clay:#ffd86b]"
            >
              {saying ? <StopIcon weight="fill" className="size-6" aria-hidden /> : <SpeakerHighIcon weight="fill" className="size-6" aria-hidden />}
              {saying ? "Stop" : "Alif, Ba, Ta… all the letters"}
              <span lang="ur" className="urdu-text font-normal">
                {saying ? "روکیں" : "الف، با، تا… سب حروف"}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={toggleTutor}
            aria-pressed={tutorOn}
            className="clay clay-press flex min-h-14 w-full items-center justify-center gap-2 px-5 text-base font-extrabold [--clay:#8fa8ff]"
          >
            {tutorOn ? <PauseIcon weight="fill" className="size-6" aria-hidden /> : <PlayIcon weight="fill" className="size-6" aria-hidden />}
            {tutorOn ? "Pause the tutor" : "Start the tutor"}
            <span lang="ur" className="urdu-text font-normal">
              {tutorOn ? "روکیں" : "ٹیوٹر شروع کریں"}
            </span>
          </button>
          <div role="radiogroup" aria-label="Time to say it" className="flex items-center gap-1.5 text-sm font-bold">
            <span className="mr-1 text-[#0b1026]/70">
              Time to say it <span lang="ur" className="urdu-text font-normal">بولنے کا وقت</span>
            </span>
            {PAUSES.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={pause === s}
                onClick={() => setPause(s)}
                className={cn(
                  "min-h-11 min-w-12 rounded-full px-2 font-extrabold",
                  pause === s ? "bg-[#f5c451]" : "bg-[#f6ecd0]",
                )}
              >
                {s}s
              </button>
            ))}
          </div>
        </div>
      </section>

      {finished && (
        <div className="clay kw-rise px-6 py-5 text-center [--clay:#fff4dc]">
          <p lang="ur" className="urdu-text text-3xl">
            ماشاءاللہ
          </p>
          <p className="mt-1 font-extrabold">You read every word of this lesson!</p>
          <p lang="ur" className="urdu-text text-lg">
            آپ نے اس سبق کا ہر لفظ پڑھ لیا
          </p>
        </div>
      )}

      {/* Every word of the lesson: tap one to go to it */}
      <section aria-label="Words of this lesson">
        <h2 className="mb-2 flex items-center justify-between text-[#fff8e6]">
          <span className="font-display-tight text-xl font-semibold">
            {lesson.en}
            <span lang="ur" className="urdu-text ml-2 text-lg font-normal text-[#f5c451]">
              {lesson.ur}
            </span>
          </span>
          <span className="flex items-center gap-1 text-sm font-bold text-[#f5c451]">
            <StarIcon weight="fill" className="size-4" aria-hidden /> {learned} / {lesson.items.length}
          </span>
        </h2>
        <ul className="grid grid-cols-4 gap-2.5 sm:grid-cols-6">
          {lesson.items.map((w, i) => {
            const isDone = done.has(doneId(lesson, w));
            return (
              <li key={w.id}>
                <button
                  type="button"
                  // Tapping a card says it, like pointing at a letter with the teacher
                  onClick={() => {
                    stopAll();
                    listen(i);
                  }}
                  aria-current={i === index ? "true" : undefined}
                  aria-label={`${w.letter ? w.letter.en : w.transliteration || `Word ${i + 1}`}${isDone ? ", read" : ""}`}
                  className="clay clay-press relative grid h-16 w-full place-items-center [border-radius:20px]"
                  style={{ ["--clay" as string]: i === index ? "#ffd86b" : "#fff4dc" }}
                >
                  <span lang="ar" dir="rtl" translate="no" className="quran-text text-2xl leading-none">
                    {w.letter ? w.letter.char : w.text}
                  </span>
                  {isDone && (
                    <span className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-[#3cc6b4]">
                      <StarIcon weight="fill" className="size-3" aria-hidden />
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Questions go to grown-ups: the teacher page and the library are in the main app */}
      <Link
        href="/ask"
        className="clay clay-press flex min-h-14 items-center justify-center gap-2 px-5 text-center text-sm font-extrabold [--clay:#fff4dc]"
      >
        <UsersThreeIcon weight="duotone" className="size-6 shrink-0" aria-hidden />
        <span>
          Questions? Ask a grown-up, or open Ask a Teacher
          <span lang="ur" className="urdu-text block text-base font-normal leading-[1.8]">
            سوال ہو تو بڑوں سے پوچھیں
          </span>
        </span>
      </Link>
    </div>
  );
}
