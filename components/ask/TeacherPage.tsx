"use client";
import { useCallback, useEffect, useState } from "react";
import {
  answerQuestion,
  getTeacherPreviewStatus,
  hideQuestion,
  listMyAnswers,
  listOpenQuestions,
  loginTeacherPreview,
  logoutTeacherPreview,
  simulateWrongPasscodePreview,
  subscribeToAskUpdates,
  LIVE_BACKEND,
} from "./data";
import { LibrarySearch } from "@/components/sources/LibrarySearch";
import { formatPages, QafPassageCard, type QafSource } from "@/components/sources/QafPassageCard";
import { AskShell } from "./AskShell";
import { AskHeading, AskInput, AskNotice, AskPanel, AskPrimaryButton, AskSecondaryButton, AskTextarea, LoadingAsk, TeacherBadge } from "./AskUI";
import { MAX_ANSWER_SOURCES, type Question, type TeacherAnswer, type TeacherPreviewStatus } from "./types";

const EMPTY_STATUS: TeacherPreviewStatus = { loggedIn: false, failedAttempts: 0, lockedUntil: null };

function clockRemaining(target: number | null, now: number): string | null {
  if (!target) return null;
  if (now === 0) return "15:00";
  if (target <= now) return null;
  const seconds = Math.ceil((target - now) / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function TeacherAnswerCard({ item }: { item: TeacherAnswer }) {
  return <article className="min-w-0 rounded-xl border border-[var(--border,#E6E1D6)] bg-[var(--bg,#FAF7F0)] p-4">
    <p className="break-words font-semibold [overflow-wrap:anywhere]">{item.question.body}</p>
    <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 [overflow-wrap:anywhere]">{item.body}</p>
    {item.sources && item.sources.length > 0 && <div className="mt-3 grid gap-3">{item.sources.map((source) => <QafPassageCard key={source.id} source={source} />)}</div>}
    <div className="mt-3 flex flex-wrap items-center gap-2"><span className="break-words text-sm font-medium [overflow-wrap:anywhere]">{item.teacher.display_name}</span><TeacherBadge type={item.teacher.teacher_type} /><time dateTime={item.created_at} className="text-xs text-[var(--muted,#5B6070)]">{new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.created_at))}</time></div>
  </article>;
}

function OpenQuestion({ question, onDone }: { question: Question; onDone: () => void }) {
  const [answer, setAnswer] = useState("");
  const [reason, setReason] = useState("");
  const [hideMode, setHideMode] = useState(false);
  const [sources, setSources] = useState<QafSource[]>([]);
  const [showLibrary, setShowLibrary] = useState(false);

  function toggleSource(source: QafSource) {
    setSources((current) => current.some((s) => s.id === source.id)
      ? current.filter((s) => s.id !== source.id)
      : current.length < MAX_ANSWER_SOURCES ? [...current, source] : current);
  }
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function sendAnswer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    const normalized = answer.trim();
    if (normalized.length < 2 || normalized.length > 2000) { setError("Answer must be between 2 and 2,000 characters."); return; }
    setBusy(true);
    try { await answerQuestion(question.id, normalized, sources); onDone(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "The answer could not be saved. Try again."); }
    finally { setBusy(false); }
  }

  async function hide(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    if (!reason.trim() || reason.trim().length > 500) { setError("Add a reason, up to 500 characters."); return; }
    setBusy(true);
    try { await hideQuestion(question.id, reason.trim()); onDone(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "The question could not be hidden. Try again."); }
    finally { setBusy(false); }
  }

  return <article className="min-w-0 rounded-2xl border border-[var(--border,#E6E1D6)] bg-[var(--surface,#FFFFFF)] p-5">
    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted,#5B6070)]">Open question{question.night ? ` · Night ${question.night}` : ""}</p>
    <h3 className="mt-2 break-words text-lg font-semibold leading-7 [overflow-wrap:anywhere]">{question.body}</h3>
    <p className="mt-2 text-sm text-[var(--muted,#5B6070)]">{question.first_name ? `Asked by ${question.first_name}` : "Asked by a neighbour"}</p>
    {!hideMode ? <form onSubmit={(event) => void sendAnswer(event)} noValidate className="mt-5 space-y-3">
      <AskTextarea id={`answer-${question.id}`} label="Your answer" hint="Write your own answer. This app never suggests or generates answers." value={answer} onChange={(event) => setAnswer(event.target.value)} rows={4} maxLength={2000} counter={`${answer.length}/2000`} />
      <div className="min-w-0 rounded-xl border border-[var(--border,#E6E1D6)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold">Classical sources (optional) · {sources.length}/{MAX_ANSWER_SOURCES}</p>
          <AskSecondaryButton type="button" aria-expanded={showLibrary} onClick={() => setShowLibrary((open) => !open)}>{showLibrary ? "Close library" : "Search the library"}</AskSecondaryButton>
        </div>
        {sources.length > 0 && <ul className="mt-3 space-y-2">{sources.map((source) => <li key={source.id} className="flex min-w-0 flex-wrap items-center justify-between gap-2 text-sm">
          <span className="min-w-0 break-words">{source.book.title} · {source.author.name}{formatPages(source.pages) ? ` · ${formatPages(source.pages)}` : ""}</span>
          <button type="button" onClick={() => toggleSource(source)} className="inline-flex min-h-11 items-center font-medium text-[var(--accent,#946714)] underline underline-offset-4">Remove</button>
        </li>)}</ul>}
        <p className="mt-2 text-xs leading-5 text-[var(--muted,#5B6070)]">Attach passages you have read and checked. They are shown under your answer in their original Arabic, with book and page.</p>
        {showLibrary && <LibrarySearch mode="pick" picked={sources} onToggle={toggleSource} maxPick={MAX_ANSWER_SOURCES} className="mt-4" />}
      </div>
      {error && <AskNotice tone="warning">{error}</AskNotice>}
      <div className="flex flex-wrap gap-2"><AskPrimaryButton type="submit" disabled={busy}>{busy ? "Saving…" : "Save answer"}</AskPrimaryButton><AskSecondaryButton type="button" onClick={() => { setHideMode(true); setError(""); }}>Hide</AskSecondaryButton></div>
    </form> : <form onSubmit={(event) => void hide(event)} noValidate className="mt-5 space-y-3">
      <AskTextarea id={`hide-reason-${question.id}`} label="Reason for hiding this question" value={reason} onChange={(event) => setReason(event.target.value)} rows={3} maxLength={500} counter={`${reason.length}/500`} />
      {error && <AskNotice tone="warning">{error}</AskNotice>}
      <div className="flex flex-wrap gap-2"><AskPrimaryButton type="submit" disabled={busy}>{busy ? "Hiding…" : "Hide question"}</AskPrimaryButton><AskSecondaryButton type="button" onClick={() => { setHideMode(false); setError(""); }}>Cancel</AskSecondaryButton></div>
    </form>}
  </article>;
}

export function TeacherPage() {
  const [status, setStatus] = useState<TeacherPreviewStatus>(EMPTY_STATUS);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<TeacherAnswer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [passcode, setPasscode] = useState("");
  const [now, setNow] = useState(0);

  const load = useCallback(async () => {
    setError("");
    try {
      const current = await getTeacherPreviewStatus();
      setStatus(current);
      if (current.loggedIn) {
        const [open, mine] = await Promise.all([listOpenQuestions(), listMyAnswers()]);
        setQuestions(open); setAnswers(mine);
      } else {
        setQuestions([]); setAnswers([]);
      }
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The teacher preview could not be loaded. Try again."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => { void load(); }, 0);
    const unsubscribe = subscribeToAskUpdates(() => { void load(); });
    return () => { window.clearTimeout(initial); unsubscribe(); };
  }, [load]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  async function previewLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    try { await loginTeacherPreview(passcode); setPasscode(""); await load(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "The preview could not be opened."); }
  }

  async function wrongPasscode() {
    setError("");
    try { setPasscode(""); setStatus(await simulateWrongPasscodePreview()); setError("That passcode is not right."); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "That passcode is not right."); }
  }

  async function logout() {
    try { await logoutTeacherPreview(); setStatus(EMPTY_STATUS); setQuestions([]); setAnswers([]); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not end this preview session."); }
  }

  const remaining = clockRemaining(status.lockedUntil, now);
  const locked = status.lockedUntil !== null && (now === 0 || status.lockedUntil > now);

  return <AskShell>
    <AskHeading title={LIVE_BACKEND ? "Teacher workspace" : "Teacher preview"} subtitle={LIVE_BACKEND ? "For vetted volunteer teachers. Sign in with the passcode you were given." : "A local-only interface preview. It does not authenticate a teacher or protect data."} backHref="/ask" backText="Ask a Teacher" />
    {loading ? <AskPanel><LoadingAsk label="Loading teacher preview…" /></AskPanel>
      : error && !status.loggedIn && status.failedAttempts === 0 ? <AskPanel><AskNotice tone="warning">{error}</AskNotice><button type="button" onClick={() => { setLoading(true); void load(); }} className="mt-3 inline-flex min-h-11 items-center underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent,#946714)]">Try again</button></AskPanel>
        : status.loggedIn ? <div className="space-y-5">
          <AskPanel>
            <div className="flex min-w-0 flex-wrap items-start justify-between gap-4">
              <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent,#946714)]">{LIVE_BACKEND ? "Teacher workspace" : "Teacher workspace · Preview"}</p><h2 className="mt-1 break-words text-xl font-semibold [overflow-wrap:anywhere]">Open questions</h2></div>
              <AskSecondaryButton onClick={() => void logout()}>{LIVE_BACKEND ? "Sign out" : "End preview"}</AskSecondaryButton>
            </div>
            <div className="mt-4"><AskNotice tone="warning">Please keep answers short and clear. Mention when scholars differ.</AskNotice></div>
            <p className="mt-3 text-xs leading-5 text-[var(--muted,#5B6070)]">{LIVE_BACKEND ? "Your answer is published with your display name as soon as you save it. New questions appear here automatically." : "Answers you type are stored only in this browser demo. No real teacher identity is verified."}</p>
          </AskPanel>
          {error && <AskPanel><AskNotice tone="warning">{error}</AskNotice><button type="button" onClick={() => { setLoading(true); void load(); }} className="mt-3 inline-flex min-h-11 items-center underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent,#946714)]">Try again</button></AskPanel>}
          {questions.length === 0
            ? <AskPanel><p className="font-semibold">No open questions.</p><p className="mt-1 text-sm text-[var(--muted,#5B6070)]">{LIVE_BACKEND ? "New questions will appear here." : "New local demo questions will appear here."}</p></AskPanel>
            : <div className="space-y-4">{questions.map((question) => <OpenQuestion key={question.id} question={question} onDone={() => void load()} />)}</div>}
          <AskPanel><p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent,#946714)]">{LIVE_BACKEND ? "Your answers" : "Your preview answers"}</p><h2 className="mt-1 break-words text-xl font-semibold [overflow-wrap:anywhere]">My answers</h2>
            {answers.length === 0 ? <p className="mt-3 text-sm text-[var(--muted,#5B6070)]">{LIVE_BACKEND ? "No answers yet. Write one above to see it here." : "No preview answers yet. Write an answer above to see it here."}</p> : <div className="mt-4 space-y-3">{answers.map((item) => <TeacherAnswerCard key={item.id} item={item} />)}</div>}
          </AskPanel>
        </div>
        : <AskPanel>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent,#946714)]">{LIVE_BACKEND ? "Teacher sign-in" : "Teacher access preview"}</p>
          <h2 className="mt-1 break-words text-xl font-semibold [overflow-wrap:anywhere]">Open the teacher dashboard</h2>
          {!LIVE_BACKEND && <div className="mt-4"><AskNotice tone="warning">Preview only. No passcode is checked or saved, and this page is not secure authentication. Any non-empty entry opens the sample dashboard. Use the separate simulation button to show a wrong-passcode state.</AskNotice></div>}
          {locked && <div className="mt-4"><AskNotice tone="warning">That passcode is not right. Preview lockout: try again in {remaining}.</AskNotice></div>}
          {error && <div className="mt-4"><AskNotice tone="warning">{error}</AskNotice></div>}
          <form onSubmit={(event) => void previewLogin(event)} className="mt-5 space-y-4">
            <AskInput label={LIVE_BACKEND ? "Passcode" : "Passcode (preview only)"} type="password" autoComplete={LIVE_BACKEND ? "current-password" : "off"} value={passcode} onChange={(event) => setPasscode(event.target.value)} hint={LIVE_BACKEND ? "After 5 wrong tries, sign-in pauses for 15 minutes." : "The value stays in temporary form state and is never stored or checked."} />
            <AskPrimaryButton type="submit" disabled={locked || !passcode.trim()}>{LIVE_BACKEND ? "Sign in" : "Preview teacher dashboard"}</AskPrimaryButton>
          </form>
          {!LIVE_BACKEND && <div className="mt-5 border-t border-[var(--border,#E6E1D6)] pt-4">
            <p className="text-sm leading-6 text-[var(--muted,#5B6070)]">To preview the error and local-only lockout states:</p>
            <AskSecondaryButton className="mt-2" type="button" disabled={locked} onClick={() => void wrongPasscode()}>Simulate wrong-passcode state</AskSecondaryButton>
            <p className="mt-2 text-xs text-[var(--muted,#5B6070)]">Simulated failures: {status.failedAttempts}/5 · After five, this browser demo locks for 15 minutes. This is not real security.</p>
          </div>}
        </AskPanel>}
  </AskShell>;
}
