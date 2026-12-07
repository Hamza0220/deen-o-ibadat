"use client";
import { useState } from "react";
import { QafPassageCard } from "@/components/sources/QafPassageCard";
import { ReportForm } from "./ReportForm";
import { TeacherBadge } from "./AskUI";
import type { AnsweredQuestion } from "./types";

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function AnsweredList({ questions }: { questions: AnsweredQuestion[] }) {
  const [reportTarget, setReportTarget] = useState<{ type: "question" | "answer"; id: string } | null>(null);
  if (questions.length === 0) {
    return <div className="rounded-2xl border border-dashed border-[var(--border,#E6E1D6)] bg-[var(--surface,#FFFFFF)] px-5 py-8 text-center">
      <p className="text-lg font-semibold">No answers yet. Be the first to ask.</p>
      <p className="mt-2 text-sm leading-6 text-[var(--muted,#5B6070)]">When a volunteer teacher replies, the answer will appear here.</p>
    </div>;
  }
  return <div className="space-y-4">
    {questions.map((question) => <article key={question.id} className="min-w-0 rounded-2xl border border-[var(--border,#E6E1D6)] bg-[var(--surface,#FFFFFF)] p-5 sm:p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted,#5B6070)]">Question{question.night ? ` · Night ${question.night}` : ""}</p>
      <h3 className="mt-2 break-words text-lg font-semibold leading-7 [overflow-wrap:anywhere]">{question.body}</h3>
      <p className="mt-2 text-sm text-[var(--muted,#5B6070)]">{question.first_name ? `Asked by ${question.first_name}` : "Asked by a neighbour"}</p>
      <button type="button" aria-label="Report question" onClick={() => setReportTarget({ type: "question", id: question.id })} className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-[var(--accent,#946714)] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent,#946714)]">Report</button>
      {reportTarget?.type === "question" && reportTarget.id === question.id && <ReportForm targetType="question" targetId={question.id} onClose={() => setReportTarget(null)} />}
      {question.answers.map((answer) => <div key={answer.id} className="mt-4 min-w-0 border-l-2 border-[var(--accent,#946714)] pl-4 sm:pl-5">
        <p className="whitespace-pre-wrap break-words leading-7 [overflow-wrap:anywhere]">{answer.body}</p>
        {answer.sources && answer.sources.length > 0 && <div className="mt-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted,#5B6070)]">Sources the teacher attached</p>
          <div className="grid gap-3">{answer.sources.map((source) => <QafPassageCard key={source.id} source={source} />)}</div>
        </div>}
        <div className="mt-3 flex min-w-0 flex-wrap items-center gap-2">
          <span className="break-words font-semibold [overflow-wrap:anywhere]">{answer.teacher.display_name}</span><TeacherBadge type={answer.teacher.teacher_type} />
          <time dateTime={answer.created_at} className="text-sm text-[var(--muted,#5B6070)]">{formatTime(answer.created_at)}</time>
        </div>
        <button type="button" aria-label="Report answer" onClick={() => setReportTarget({ type: "answer", id: answer.id })} className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-[var(--accent,#946714)] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent,#946714)]">Report</button>
        {reportTarget?.type === "answer" && reportTarget.id === answer.id && <ReportForm targetType="answer" targetId={answer.id} onClose={() => setReportTarget(null)} />}
      </div>)}
    </article>)}
  </div>;
}
