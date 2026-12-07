"use client";
import { useCallback, useEffect, useState } from "react";
import { listAnsweredQuestions, LIVE_BACKEND, subscribeToAskUpdates } from "./data";
import { LibrarySearch } from "@/components/sources/LibrarySearch";
import { AskForm } from "./AskForm";
import { AskShell } from "./AskShell";
import { AnsweredList } from "./AnsweredList";
import { AskHeading, AskNotice, AskPanel, LoadingAsk } from "./AskUI";
import type { AnsweredQuestion } from "./types";

export function AskPage() {
  const [questions, setQuestions] = useState<AnsweredQuestion[] | null>(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try { setQuestions(await listAnsweredQuestions()); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Questions could not be loaded. Try again."); }
    finally { setRefreshing(false); }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => { setRefreshing(true); void load(); }, 0);
    const unsubscribe = subscribeToAskUpdates(() => { setRefreshing(true); void load(); });
    return () => { window.clearTimeout(initial); unsubscribe(); };
  }, [load]);

  return <AskShell>
    <AskHeading title="Ask a Teacher" subtitle="Volunteer teachers answer questions about the Quran and Ramadan." />
    <div className="grid min-w-0 gap-5 lg:grid-cols-[0.9fr_1.1fr]">
      <AskPanel>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent,#946714)]">Ask with care</p>
        <h2 className="mt-1 break-words text-xl font-semibold [overflow-wrap:anywhere]">A question for a volunteer teacher</h2>
        <p className="mt-2 mb-5 text-sm leading-6 text-[var(--muted,#5B6070)]">No account, email, or phone number needed.</p>
        <AskForm onSent={() => { setRefreshing(true); void load(); }} />
        <div className="mt-7 border-t border-[var(--border,#E6E1D6)] pt-6">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent,#946714)]">Read the sources</p>
          <h2 className="mt-1 mb-4 break-words text-xl font-semibold [overflow-wrap:anywhere]">Classical library</h2>
          <LibrarySearch />
          <p className="mt-4 text-xs leading-5 text-[var(--muted,#5B6070)]">Library search by Qaf (qaf.ai). Passages are shown unaltered; we do not translate or explain them.</p>
        </div>
      </AskPanel>
      <section className="min-w-0">
        <div className="mb-4"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent,#946714)]">Shared learning</p><h2 className="mt-1 break-words text-xl font-semibold [overflow-wrap:anywhere]">Answered questions</h2></div>
        {error ? <AskPanel><AskNotice tone="warning">{error}</AskNotice><button type="button" onClick={() => { setRefreshing(true); void load(); }} className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent,#946714)]">Try again</button></AskPanel>
          : questions === null ? <AskPanel><LoadingAsk /></AskPanel>
            : <AnsweredList questions={questions} />}
        {refreshing && questions !== null && <p aria-live="polite" className="mt-2 text-xs text-[var(--muted,#5B6070)]">{LIVE_BACKEND ? "Checking for new answers…" : "Checking for local demo updates…"}</p>}
      </section>
    </div>
    <p className="mt-6 text-xs leading-5 text-[var(--muted,#5B6070)]">Answers shown here are written by volunteer teachers. No AI-generated answers are provided.</p>
  </AskShell>;
}
