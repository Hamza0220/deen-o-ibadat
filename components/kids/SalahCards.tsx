"use client";

import { useState } from "react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BookOpenTextIcon,
  EyeIcon,
  EyeSlashIcon,
  FootprintsIcon,
  PuzzlePieceIcon,
  QuotesIcon,
} from "@phosphor-icons/react";
import type { DhikrText, NextStepQuiz, SourceNote, Teaching, WhereQuiz } from "@/lib/kids/salah-content";
import { DHIKR, SALAH_STEPS, refLabel, stepOf, type DhikrId, type SalahStep } from "@/lib/kids/salah";
import { CardTitle, Feedback, useQuestion, type HeadingRef } from "./cardParts";
import { SalahPosture } from "./SalahPosture";
import { WithSalawat } from "./Salawat";

/**
 * Cards of the two prayer stages. "How to pray": the Prophet's teaching (Bukhari 757), then the steps one by
 * one with a faceless pictogram and the words said in each, then "what comes next?". "Words of the prayer":
 * one card per word with its meaning (when the source gives it) and a hide-the-meaning switch for practice,
 * then "in which step do we say this?". Every Arabic and Urdu text here is a piece of a hadith, shown as is.
 */

const stepById = (id: string) => SALAH_STEPS.find((s) => s.id === id)!;

/** Where a text comes from, with the scholars' gradings exactly as the source gives them */
function SourceLine({ source, prefix }: { source: SourceNote; prefix?: string }) {
  return (
    <p className="text-xs leading-relaxed text-[#0b1026]/65">
      {prefix && <span>{prefix} </span>}
      {source.url ? (
        <a href={source.url} target="_blank" rel="noopener noreferrer" className="font-bold text-[#7a5a14] underline underline-offset-2">
          {source.label}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      ) : (
        <span className="font-bold text-[#7a5a14]">{source.label}</span>
      )}
      {source.grades.length > 0 && (
        <span> · {source.grades.map((g) => `${g.name}: ${g.grade}`).join(" · ")}</span>
      )}
    </p>
  );
}

/** The whole hadith, closed by default, for parents and older children */
function FullHadith({ hadith }: { hadith: DhikrText["full"] }) {
  return (
    <details className="mt-3 rounded-[18px] bg-[#0b1026]/5 p-3 text-left">
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-bold text-[#7a5a14]">
        <BookOpenTextIcon weight="duotone" className="size-5" aria-hidden />
        Full hadith
        <span lang="ur" className="urdu-text font-normal">
          پوری حدیث
        </span>
      </summary>
      <p lang="ar" dir="rtl" translate="no" className="classical-text mt-2 text-lg leading-loose text-[#0b1026]">
        {hadith.arabic}
      </p>
      <p lang="ur" dir="rtl" className="urdu-text mt-2 text-base">
        {hadith.urdu}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-[#0b1026]/80">{hadith.english}</p>
    </details>
  );
}

/* ------------------------------ How to pray ------------------------------ */

export function TeachingCard({ teaching, headingRef }: { teaching: Teaching; headingRef: HeadingRef }) {
  return (
    <>
      <CardTitle icon={<QuotesIcon weight="fill" className="size-5" aria-hidden />} en="The Prophet ﷺ teaches" ur="نبی ﷺ نے سکھایا" headingRef={headingRef} />
      <p className="mt-3 text-center font-bold">
        A man asked the Prophet <WithSalawat text="ﷺ" /> to teach him the prayer. This is what he taught.
        <span lang="ur" className="urdu-text block font-normal">
          ایک صحابی نے نماز سیکھنی چاہی تو نبی <WithSalawat text="ﷺ" /> نے یوں سکھایا
        </span>
      </p>
      {teaching.arabic && (
        <p lang="ar" dir="rtl" translate="no" className="classical-text mt-4 text-center text-xl leading-loose text-[#0b1026]">
          {teaching.arabic}
        </p>
      )}
      <ol dir="rtl" className="mt-4 space-y-2">
        {teaching.urduLines.map((line, i) => (
          <li key={i} className="flex items-start gap-3 rounded-[18px] bg-[#0b1026]/5 px-3 py-2">
            <span className="clay grid size-8 shrink-0 place-items-center rounded-full text-sm font-extrabold [--clay:#ffe08a]">
              {i + 1}
            </span>
            <span lang="ur" className="urdu-text text-lg">
              {line}
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-4 text-center">
        <SourceLine source={teaching.source} />
      </div>
      <FullHadith hadith={teaching.full} />
    </>
  );
}

/** The words said in a step: Arabic lines, under the name of the words */
function SayBox({ ids, dhikr }: { ids: DhikrId[]; dhikr: Partial<Record<DhikrId, DhikrText>> }) {
  const found = ids.flatMap((id) => (dhikr[id] ? [dhikr[id]] : []));
  if (found.length === 0) return null;
  return (
    <div className="mt-4 space-y-3">
      {found.map((d) => (
        <div key={d.id} className="rounded-[20px] bg-[#0b1026]/5 p-3 text-center">
          <p className="text-sm font-extrabold text-[#7a5a14]">
            <WithSalawat text={DHIKR[d.id].en} />
            <span aria-hidden> · </span>
            <span lang="ur" className="urdu-text font-normal">
              {DHIKR[d.id].ur}
            </span>
          </p>
          {d.lines.map((line, i) => (
            <p key={i} lang="ar" dir="rtl" translate="no" className="classical-text mt-1 text-xl leading-loose text-[#0b1026]">
              {line}
            </p>
          ))}
          <SourceLine source={d.source} />
        </div>
      ))}
    </div>
  );
}

export function StepsCard({ dhikr, headingRef }: { dhikr: Partial<Record<DhikrId, DhikrText>>; headingRef: HeadingRef }) {
  const [at, setAt] = useState(0);
  const step = SALAH_STEPS[at];
  return (
    <>
      <CardTitle icon={<FootprintsIcon weight="fill" className="size-5" aria-hidden />} en="Step by step" ur="قدم بہ قدم" headingRef={headingRef} />

      {/* A strip of all steps: tap one to jump to it */}
      <ol className="mt-4 flex gap-1.5 overflow-x-auto pb-1" aria-label="All steps">
        {SALAH_STEPS.map((s, i) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => setAt(i)}
              aria-current={i === at ? "step" : undefined}
              aria-label={`Step ${i + 1}: ${s.en}`}
              className={`grid size-12 place-items-center rounded-[14px] transition-colors ${i === at ? "bg-[#f5c451] text-[#2a2350]" : "bg-[#0b1026]/5 text-[#2a2350]/70"}`}
            >
              <SalahPosture posture={s.posture} className="size-10" />
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-3 text-center" aria-live="polite">
        <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#0b1026]/60">
          Step {at + 1} of {SALAH_STEPS.length}
        </p>
        <SalahPosture posture={step.posture} className="mx-auto mt-1 size-40 text-[#2a2350]" />
        <p className="font-display-tight text-3xl font-semibold">{step.en}</p>
        <p lang="ur" className="urdu-text text-2xl text-[#7a5a14]">
          {step.ur}
        </p>
        {step.recite && (
          <p className="mt-3 rounded-[18px] bg-[#3cc6b4]/15 px-3 py-2 text-sm font-bold">
            Then recite Al-Fatiha and what you know of the Quran.
            <span lang="ur" className="urdu-text block font-normal">
              پھر سورۃ الفاتحہ اور جو قرآن یاد ہو وہ پڑھیں
            </span>
          </p>
        )}
        <SayBox ids={step.say} dhikr={dhikr} />
        <div className="mt-3">
          <SourceLine source={{ label: refLabel(step.source), url: "", grades: [] }} prefix="Order of this step:" />
        </div>
      </div>

      <div className="mt-4 flex justify-between gap-3">
        <button
          type="button"
          onClick={() => setAt((i) => Math.max(0, i - 1))}
          disabled={at === 0}
          className="clay clay-press inline-flex min-h-12 items-center gap-2 px-4 text-sm font-bold [--clay:#fff4dc] disabled:opacity-40"
        >
          <ArrowLeftIcon weight="bold" className="size-4" aria-hidden />
          Previous step
        </button>
        <button
          type="button"
          onClick={() => setAt((i) => Math.min(SALAH_STEPS.length - 1, i + 1))}
          disabled={at === SALAH_STEPS.length - 1}
          className="clay clay-press inline-flex min-h-12 items-center gap-2 px-4 text-sm font-bold [--clay:#ffe08a] disabled:opacity-40"
        >
          Next step
          <ArrowRightIcon weight="bold" className="size-4" aria-hidden />
        </button>
      </div>
      <p className="mt-4 text-center text-xs leading-relaxed text-[#0b1026]/65">
        How many rak&apos;ahs, and where the hands go: learn these from your parents or teacher.
        <span lang="ur" className="urdu-text block">
          رکعتیں کتنی ہیں اور ہاتھ کہاں رکھیں: یہ اپنے والدین یا استاد سے سیکھیں
        </span>
      </p>
    </>
  );
}

/** A step as an answer button: its pictogram and its names */
function StepOption({ step, state, onPick }: { step: SalahStep; state: string | undefined; onPick: () => void }) {
  return (
    <button type="button" onClick={onPick} data-state={state} className="brutal flex min-h-20 flex-col items-center px-2 py-2">
      <SalahPosture posture={step.posture} className="size-16" />
      <span className="text-sm font-extrabold">{step.en}</span>
      <span lang="ur" className="urdu-text text-base leading-[1.8]">
        {step.ur}
      </span>
    </button>
  );
}

export function NextStepQuestion({ quiz, onSolved, headingRef }: { quiz: NextStepQuiz; onSolved: () => void; headingRef: HeadingRef }) {
  const q = useQuestion(quiz.answer, onSolved);
  const after = stepById(quiz.after);
  return (
    <>
      <CardTitle icon={<PuzzlePieceIcon weight="fill" className="size-5" aria-hidden />} en="Remember" ur="یاد کریں" headingRef={headingRef} />
      <p className="mt-3 text-center font-bold">
        What comes after {after.en}?
        <span lang="ur" className="urdu-text block font-normal">
          {after.ur} کے بعد کیا آتا ہے؟
        </span>
      </p>
      <SalahPosture posture={after.posture} className="mx-auto mt-2 size-28 text-[#2a2350]" />
      <div className="mt-3 grid grid-cols-3 gap-3">
        {quiz.options.map((id) => (
          <StepOption key={id} step={stepById(id)} state={q.stateOf(id)} onPick={() => q.pick(id)} />
        ))}
      </div>
      <Feedback right={q.right} wrong={q.wrongCount} revealed={q.revealed} />
    </>
  );
}

/* --------------------------- Words of the prayer --------------------------- */

export function DhikrCard({ d, index, count, headingRef }: { d: DhikrText; index: number; count: number; headingRef: HeadingRef }) {
  const [hidden, setHidden] = useState(false);
  const spec = DHIKR[d.id];
  const step = stepOf(d.id);
  return (
    <>
      <CardTitle icon={<QuotesIcon weight="fill" className="size-5" aria-hidden />} en={`Words ${index + 1} of ${count}`} ur="کلمات" headingRef={headingRef} />
      <div className="mt-3 flex items-center justify-center gap-3">
        {step && <SalahPosture posture={step.posture} className="size-16 shrink-0 text-[#2a2350]" />}
        <div className="text-left">
          <p className="font-display-tight text-2xl font-semibold leading-tight">
            <WithSalawat text={spec.en} />
          </p>
          <p lang="ur" className="urdu-text text-xl text-[#7a5a14]">
            {spec.ur}
          </p>
          {step && (
            <p className="text-xs font-bold text-[#0b1026]/60">
              Said in: {step.en} · <span lang="ur">{step.ur}</span>
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 space-y-1 text-center">
        {d.lines.map((line, i) => (
          <p key={i} lang="ar" dir="rtl" translate="no" className="classical-text text-2xl leading-loose text-[#0b1026]">
            {line}
          </p>
        ))}
      </div>

      {d.meaning ? (
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setHidden((h) => !h)}
            aria-pressed={hidden}
            className="clay clay-press mx-auto flex min-h-12 items-center gap-2 px-4 text-sm font-bold [--clay:#f39bb0]"
          >
            {hidden ? <EyeIcon weight="bold" className="size-5" aria-hidden /> : <EyeSlashIcon weight="bold" className="size-5" aria-hidden />}
            {hidden ? "Show the meaning" : "Hide the meaning and test yourself"}
          </button>
          <div className="mt-3 min-h-24 rounded-[20px] bg-[#f39bb0]/15 p-4 text-center" aria-live="polite">
            {hidden ? (
              <p className="pt-4 text-sm font-bold text-[#0b1026]/70">
                Say the meaning, then tap to check.
                <span lang="ur" className="urdu-text block font-normal">
                  مطلب خود بتائیں، پھر دیکھ کر چیک کریں
                </span>
              </p>
            ) : (
              <>
                <p lang="ur" dir="rtl" className="urdu-text text-xl">
                  {d.meaning}
                </p>
                {d.meaningSource && (
                  <div className="mt-2">
                    <SourceLine source={d.meaningSource} prefix="Meaning from" />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      ) : (
        <p className="mt-4 rounded-[20px] bg-[#0b1026]/5 p-3 text-center text-sm text-[#0b1026]/70">
          This source does not give the meaning in Urdu. Ask your parents or teacher what it means.
          <span lang="ur" className="urdu-text block">
            اس حدیث میں اردو مطلب نہیں دیا گیا۔ اپنے والدین یا استاد سے مطلب پوچھیں
          </span>
        </p>
      )}

      <div className="mt-3 text-center">
        <SourceLine source={d.source} />
      </div>
      <FullHadith hadith={d.full} />
    </>
  );
}

export function WhereQuestion({
  quiz,
  dhikr,
  onSolved,
  headingRef,
}: {
  quiz: WhereQuiz;
  dhikr: DhikrText | undefined;
  onSolved: () => void;
  headingRef: HeadingRef;
}) {
  const q = useQuestion(quiz.answer, onSolved);
  return (
    <>
      <CardTitle icon={<PuzzlePieceIcon weight="fill" className="size-5" aria-hidden />} en="Remember" ur="یاد کریں" headingRef={headingRef} />
      <p className="mt-3 text-center font-bold">
        In which step do we say this?
        <span lang="ur" className="urdu-text block font-normal">
          یہ کس مرحلے میں پڑھتے ہیں؟
        </span>
      </p>
      {dhikr?.lines.map((line, i) => (
        <p key={i} lang="ar" dir="rtl" translate="no" className="classical-text mt-2 text-center text-2xl leading-loose text-[#0b1026]">
          {line}
        </p>
      ))}
      <div className="mt-3 grid grid-cols-3 gap-3">
        {quiz.options.map((id) => (
          <StepOption key={id} step={stepById(id)} state={q.stateOf(id)} onPick={() => q.pick(id)} />
        ))}
      </div>
      <Feedback right={q.right} wrong={q.wrongCount} revealed={q.revealed} />
    </>
  );
}
