"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowCounterClockwiseIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ChatsCircleIcon,
  CheckIcon,
  EarIcon,
  MicrophoneIcon,
  PauseIcon,
  PlayIcon,
  SealCheckIcon,
  SpeakerHighIcon,
  StopIcon,
} from "@phosphor-icons/react";
import { LibrarySearch } from "@/components/sources/LibrarySearch";
import { cn } from "@/lib/cn";
import type { QaidaItem, QaidaLesson } from "@/lib/qaida/lessons";

/**
 * The Qaida tutor. Each word goes through three steps, like sitting with a teacher:
 *   1. Listen: the Qari reads it (a real recording, never text-to-speech).
 *   2. Your turn: the learner says it aloud; optionally records it (kept only in this page's memory).
 *   3. Check: the Qari and the learner's voice play one after the other; the learner marks it right or tries again.
 * "Start the tutor" walks through the whole lesson by itself, leaving a pause after each word to repeat it.
 */

type Phase = "idle" | "listen" | "turn" | "record" | "check";

/* ------------------------------ Progress (device only) ------------------------------ */

const DONE_KEY = "dio:v1:qaida-done";
const DONE_EVENT = "dio-qaida-done-change";

function readDone(): string {
  try {
    return window.localStorage.getItem(DONE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function subscribeDone(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === DONE_KEY) onChange();
  };
  window.addEventListener(DONE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(DONE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function parseDone(raw: string): Set<string> {
  try {
    const list = JSON.parse(raw) as unknown;
    return new Set(Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

function saveDone(done: Set<string>) {
  try {
    window.localStorage.setItem(DONE_KEY, JSON.stringify([...done]));
  } catch {
    // Storage blocked: progress is simply not kept
  }
  window.dispatchEvent(new Event(DONE_EVENT));
}

const doneId = (lesson: QaidaLesson, item: QaidaItem) => `${lesson.id}:${item.id}`;

/* ------------------------------------ Tutor ------------------------------------ */

const PAUSES = [2, 3, 5] as const;
/** The longest a recording runs before it stops by itself */
const RECORD_MS = 5000;

export function QaidaTutor({ lessons }: { lessons: QaidaLesson[] }) {
  const [lessonIndex, setLessonIndex] = useState(0);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [tutorOn, setTutorOn] = useState(false);
  const [pause, setPause] = useState<(typeof PAUSES)[number]>(3);
  const [countdown, setCountdown] = useState(0);
  const [recording, setRecording] = useState<string | null>(null);
  const [error, setError] = useState("");
  const done = parseDone(useSyncExternalStore(subscribeDone, readDone, () => "[]"));

  const audio = useRef<HTMLAudioElement | null>(null);
  const timer = useRef<number | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const recordingUrl = useRef<string | null>(null);
  /** The tutor's on/off, read inside audio callbacks that outlive a render */
  const auto = useRef(false);

  const lesson = lessons[lessonIndex];
  const item = lesson.items[index];
  const learned = lesson.items.filter((i) => done.has(doneId(lesson, i))).length;

  // Leaving the page stops the sound and the microphone, and frees the recording
  useEffect(
    () => () => {
      if (timer.current) window.clearInterval(timer.current);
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

  function clearTimer() {
    if (timer.current) window.clearInterval(timer.current);
    timer.current = null;
    setCountdown(0);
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

  /** Step 1: the Qari reads word `i` of the lesson. With the tutor on, the next word follows after a pause. */
  function listen(i: number) {
    const next = lesson.items[i];
    if (!next) return;
    clearTimer();
    forgetRecording();
    setError("");
    setIndex(i);
    setPhase("listen");
    const el = player();
    el.onended = () => {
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
    };
    el.onerror = () => {
      setPhase("idle");
      setError("The Qari's audio for this word did not load. Check the connection, then press Listen again.");
    };
    el.src = next.audio;
    el.play().catch(() => setPhase("idle"));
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

  /** Step 2 (optional): record the learner's own reading, kept only in memory */
  async function record() {
    if (phase === "record") {
      recorder.current?.stop();
      return;
    }
    stopAll();
    setError("");
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setError("This browser cannot record. You can still read aloud after the Qari without recording.");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError("The microphone is off for this site. You can still read aloud after the Qari without recording.");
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

  /** Step 3: the Qari, then the learner's own voice */
  function compare(mine = recording) {
    if (!mine) return;
    clearTimer();
    const el = player();
    el.onerror = null;
    el.onended = () => {
      el.onended = null;
      el.src = mine;
      el.play().catch(() => {});
    };
    el.src = item.audio;
    el.play().catch(() => {});
  }

  function markRight() {
    const next = new Set(done);
    next.add(doneId(lesson, item));
    saveDone(next);
    go(index + 1 < lesson.items.length ? index + 1 : index);
  }

  /** Moves to word `i` without playing it */
  function go(i: number) {
    stopAll();
    forgetRecording();
    setError("");
    setPhase("idle");
    setIndex(Math.max(0, Math.min(lesson.items.length - 1, i)));
  }

  function chooseLesson(i: number) {
    stopAll();
    forgetRecording();
    setError("");
    setPhase("idle");
    setLessonIndex(i);
    // Start where this lesson was left: the first word not yet marked right
    const items = lessons[i].items;
    const first = items.findIndex((w) => !done.has(doneId(lessons[i], w)));
    setIndex(first < 0 ? 0 : first);
  }

  const STEPS: { id: Phase[]; en: string; ur: string; Icon: typeof EarIcon }[] = [
    { id: ["listen"], en: "Listen", ur: "سنیں", Icon: EarIcon },
    { id: ["turn", "record"], en: "Your turn", ur: "آپ پڑھیں", Icon: MicrophoneIcon },
    { id: ["check"], en: "Check", ur: "جانچیں", Icon: SealCheckIcon },
  ];

  const status =
    phase === "listen"
      ? "Listen to the Qari"
      : phase === "turn"
        ? tutorOn
          ? `Now you read it aloud${countdown > 0 ? ` · ${countdown}` : ""}`
          : "Now you read it aloud, or record yourself"
        : phase === "record"
          ? `Recording · ${countdown}`
          : phase === "check"
            ? "Compare: the Qari, then you"
            : "Press Listen, or start the tutor";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <div className="grid min-w-0 gap-5">
        {/* Lessons: a swipeable row on phones */}
        <nav aria-label="Lessons" className="-mx-4 -my-2 overflow-x-auto px-4 py-2 [scrollbar-width:none] sm:mx-0 sm:px-0">
          <ul className="flex snap-x gap-2.5">
            {lessons.map((l, i) => {
              const count = l.items.filter((w) => done.has(doneId(l, w))).length;
              const active = i === lessonIndex;
              return (
                <li key={l.id} className="snap-start">
                  <button
                    type="button"
                    onClick={() => chooseLesson(i)}
                    aria-current={active ? "step" : undefined}
                    className={cn(
                      "flex min-h-16 w-44 flex-col items-start justify-center rounded-2xl px-4 py-2 text-left transition-colors",
                      active ? "metal-gold text-[#1c1917]" : "neu-raised-sm neu-press",
                    )}
                  >
                    <span className="text-[0.7rem] font-semibold uppercase tracking-wider opacity-75">
                      Lesson {l.number} · {count}/{l.items.length}
                    </span>
                    <span className="text-sm font-semibold leading-tight">
                      <span data-tr-lang="ur" lang="ur" className="urdu-text">
                        {l.ur}
                      </span>
                      <span data-tr-lang="en">{l.en}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* The tutor's stage */}
        <section
          aria-label="Tutor"
          className="relative overflow-hidden rounded-[2rem] bg-[linear-gradient(160deg,#0b1026_0%,#1e1a4f_55%,#3d2f72_100%)] p-5 text-[#fff8e6] shadow-[0_24px_60px_-24px_rgba(11,16,38,0.8)] sm:p-7"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 -top-24 h-56 bg-[radial-gradient(closest-side,rgba(245,196,81,0.28),transparent)]"
          />
          <div className="relative flex items-center justify-between gap-3 text-xs font-semibold">
            <p className="text-[#f5c451]">
              <span data-tr-lang="ur" lang="ur" className="urdu-text text-sm">
                {lesson.aboutUr}
              </span>
              <span data-tr-lang="en">{lesson.aboutEn}</span>
            </p>
            <p className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 tabular-nums">
              {index + 1} / {lesson.items.length}
            </p>
          </div>

          {/* What is being read */}
          <div className="relative mt-4 flex min-h-56 flex-col items-center justify-center text-center">
            {item.letter && (
              <div className="mb-2 flex items-baseline gap-3">
                <span lang="ar" dir="rtl" translate="no" className="quran-text text-8xl leading-[1.3] text-[#ffe08a]">
                  {item.letter.char}
                </span>
                <span className="text-left text-sm font-semibold">
                  {item.letter.en}
                  <span lang="ur" className="urdu-text block text-base font-normal text-white/70">
                    {item.letter.ur}
                  </span>
                </span>
              </div>
            )}
            <p
              lang="ar"
              dir="rtl"
              translate="no"
              className={cn(
                "quran-text leading-[1.8] transition-colors duration-300",
                item.letter ? "text-4xl" : "text-6xl sm:text-7xl",
                phase === "listen" ? "text-[#ffe08a] drop-shadow-[0_0_24px_rgba(255,224,138,0.55)]" : "text-white",
              )}
            >
              {item.text}
            </p>
            {item.transliteration && <p className="mt-1 text-sm italic text-white/70">{item.transliteration}</p>}
            {(item.ur || item.en) && (
              <p className="mt-1 text-sm text-white/85">
                <span data-tr-lang="ur" lang="ur" className="urdu-text text-base">
                  {item.ur}
                </span>
                <span data-tr-lang="en">{item.en}</span>
              </p>
            )}
            <p className="mt-2 text-[0.7rem] text-white/50">Quran {item.verseKey}</p>
          </div>

          {/* Steps of the lesson */}
          <ol className="relative mt-4 grid grid-cols-3 gap-2" aria-label="Steps">
            {STEPS.map(({ id, en, ur, Icon }, i) => {
              const active = id.includes(phase);
              return (
                <li
                  key={en}
                  className={cn(
                    "flex flex-col items-center gap-0.5 rounded-2xl px-1 py-2 text-center text-[0.7rem] font-semibold transition-all duration-300",
                    active ? "bg-[#f5c451] text-[#1c1917] shadow-[0_8px_20px_-8px_rgba(245,196,81,0.8)]" : "bg-white/8 text-white/70",
                  )}
                >
                  <Icon size={18} weight={active ? "fill" : "regular"} aria-hidden />
                  <span>
                    {i + 1}. {en}
                  </span>
                  <span lang="ur" className="urdu-text text-xs font-normal leading-none">
                    {ur}
                  </span>
                </li>
              );
            })}
          </ol>

          <p aria-live="polite" className="relative mt-3 min-h-5 text-center text-sm font-semibold text-[#ffe08a]">
            {status}
          </p>

          {/* Controls */}
          <div className="relative mt-4 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => go(index - 1)}
              disabled={index === 0}
              aria-label="Previous"
              className="grid size-12 place-items-center rounded-full bg-white/10 transition active:scale-90 disabled:opacity-30"
            >
              <ArrowLeftIcon size={20} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => listen(index)}
              aria-label="Listen to the Qari"
              className="flex min-h-14 items-center gap-2 rounded-full bg-[#f5c451] px-6 font-semibold text-[#1c1917] shadow-[0_10px_24px_-8px_rgba(245,196,81,0.9)] transition active:scale-95"
            >
              <SpeakerHighIcon size={22} weight="fill" aria-hidden /> Listen
            </button>
            <button
              type="button"
              onClick={record}
              aria-label={phase === "record" ? "Stop recording" : "Record yourself"}
              aria-pressed={phase === "record"}
              className={cn(
                "grid size-14 place-items-center rounded-full transition active:scale-90",
                phase === "record" ? "animate-pulse bg-[#f39bb0] text-[#1c1917]" : "bg-white/15",
              )}
            >
              {phase === "record" ? <StopIcon size={22} weight="fill" aria-hidden /> : <MicrophoneIcon size={24} aria-hidden />}
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              disabled={index === lesson.items.length - 1}
              aria-label="Next"
              className="grid size-12 place-items-center rounded-full bg-white/10 transition active:scale-90 disabled:opacity-30"
            >
              <ArrowRightIcon size={20} aria-hidden />
            </button>
          </div>

          {phase === "check" && recording && (
            <div className="relative mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => compare()}
                className="flex min-h-11 items-center gap-1.5 rounded-full bg-white/12 px-4 text-sm font-semibold"
              >
                <PlayIcon size={16} weight="fill" aria-hidden /> Compare again
              </button>
              <button
                type="button"
                onClick={() => listen(index)}
                className="flex min-h-11 items-center gap-1.5 rounded-full bg-white/12 px-4 text-sm font-semibold"
              >
                <ArrowCounterClockwiseIcon size={16} aria-hidden /> Try again
              </button>
              <button
                type="button"
                onClick={markRight}
                className="flex min-h-11 items-center gap-1.5 rounded-full bg-[#3cc6b4] px-4 text-sm font-semibold text-[#0b1026]"
              >
                <CheckIcon size={16} weight="bold" aria-hidden /> I read it right
              </button>
            </div>
          )}

          {error && (
            <p role="alert" className="relative mt-3 text-center text-sm text-[#f39bb0]">
              {error}
            </p>
          )}

          {/* The tutor mode: goes through the lesson by itself */}
          <div className="relative mt-5 flex flex-col items-center gap-3 border-t border-white/10 pt-4 sm:flex-row sm:justify-between">
            <button
              type="button"
              onClick={toggleTutor}
              aria-pressed={tutorOn}
              className={cn(
                "flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-5 font-semibold transition active:scale-95 sm:w-auto",
                tutorOn ? "bg-white text-[#1c1917]" : "bg-white/12 ring-1 ring-[#f5c451]/50",
              )}
            >
              {tutorOn ? <PauseIcon size={18} weight="fill" aria-hidden /> : <PlayIcon size={18} weight="fill" aria-hidden />}
              {tutorOn ? "Pause the tutor" : "Start the tutor"}
              <span lang="ur" className="urdu-text text-sm font-normal opacity-80">
                {tutorOn ? "روکیں" : "شروع کریں"}
              </span>
            </button>
            <div role="radiogroup" aria-label="Pause to repeat" className="flex items-center gap-1 text-xs">
              <span className="mr-1 text-white/70">Pause</span>
              {PAUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={pause === s}
                  onClick={() => setPause(s)}
                  className={cn(
                    "min-h-9 min-w-11 rounded-full px-2 font-semibold",
                    pause === s ? "bg-[#f5c451] text-[#1c1917]" : "bg-white/10",
                  )}
                >
                  {s}s
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Every word of the lesson: tap one to go to it */}
        <section aria-label="Words of this lesson">
          <div className="mb-2 flex items-center justify-between text-sm">
            <h2 className="font-semibold">
              <span data-tr-lang="ur" lang="ur" className="urdu-text">
                {lesson.ur}
              </span>
              <span data-tr-lang="en">{lesson.en}</span>
            </h2>
            <span className="text-muted">
              {learned} of {lesson.items.length} read right
            </span>
          </div>
          <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6 xl:grid-cols-8">
            {lesson.items.map((w, i) => {
              const isDone = done.has(doneId(lesson, w));
              return (
                <li key={w.id}>
                  <button
                    type="button"
                    onClick={() => go(i)}
                    aria-current={i === index ? "true" : undefined}
                    aria-label={`${w.letter ? w.letter.en : w.transliteration || `Word ${i + 1}`}${isDone ? ", read right" : ""}`}
                    className={cn(
                      "relative grid h-16 w-full place-items-center rounded-2xl transition active:scale-95",
                      i === index ? "metal-gold text-[#1c1917]" : "neu-raised-sm",
                    )}
                  >
                    <span lang="ar" dir="rtl" translate="no" className="quran-text text-2xl leading-none">
                      {w.letter ? w.letter.char : w.text}
                    </span>
                    {isDone && (
                      <span className="absolute right-1 top-1 grid size-4 place-items-center rounded-full bg-[#3cc6b4] text-[#0b1026]">
                        <CheckIcon size={10} weight="bold" aria-hidden />
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* Questions: answered from the books, with the reference, or by a teacher; never by AI */}
      <aside aria-labelledby="qaida-ask" className="neu-raised rounded-[1.75rem] p-5 lg:sticky lg:top-6">
        <h2 id="qaida-ask" className="text-lg font-semibold">
          Have a question?{" "}
          <span lang="ur" className="urdu-text font-normal text-muted">
            سوال ہے؟
          </span>
        </h2>
        <p className="mt-1 text-sm leading-6 text-muted">
          Search the classical books: each passage is shown as printed, with its book, volume and page, so you can
          check it. No answer here is written by AI.
        </p>
        <LibrarySearch className="mt-4" />
        <Link
          href="/ask"
          className="neu-raised-sm neu-press mt-4 flex min-h-12 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold"
        >
          <ChatsCircleIcon size={18} aria-hidden /> Ask a teacher instead
        </Link>
      </aside>
    </div>
  );
}
