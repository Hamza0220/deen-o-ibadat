"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createSignup, getEvent, listSignups, LIVE_BACKEND, reportEvent, subscribeToIftarUpdates } from "./data";
import type { IftarCategory, IftarEvent, IftarSignup } from "./types";
import { IFTAR_CATEGORIES } from "./types";
import { IftarShell } from "./IftarShell";
import { InlineNotice, LoadingState, PageHeading, Panel, PrimaryButton, TextArea, TextInput } from "./IftarUI";

export function PublicEventPage({ id }: { id: string }) {
  const [event, setEvent] = useState<IftarEvent | null>(null);
  const [signups, setSignups] = useState<IftarSignup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<IftarCategory | null>(null);
  const [firstName, setFirstName] = useState("");
  const [note, setNote] = useState("");
  const [plates, setPlates] = useState(1);
  const [signupError, setSignupError] = useState("");
  const [signupBusy, setSignupBusy] = useState(false);
  const [signupMessage, setSignupMessage] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportState, setReportState] = useState("");
  const [reportError, setReportError] = useState("");
  const [reportBusy, setReportBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const [found, rows] = await Promise.all([getEvent(id), listSignups(id)]);
      if (!found) { setEvent(null); setSignups([]); setError("We couldn't find this iftar. Check the link."); }
      else { setEvent(found); setSignups(rows); setError(""); }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong. Please try again.");
    } finally { setLoading(false); }
  }, [id]);
  useEffect(() => {
    const initialLoad = window.setTimeout(() => { void refresh(); }, 0);
    const unsubscribe = subscribeToIftarUpdates(() => void refresh());
    return () => { window.clearTimeout(initialLoad); unsubscribe(); };
  }, [refresh]);

  const covered = useMemo(() => Math.min(event?.headcount ?? 0, signups.filter((item) => item.category !== "extra_plate").reduce((sum, item) => sum + item.plates, 0)), [event?.headcount, signups]);

  async function submitSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSignupError(""); setSignupMessage("");
    if (!selectedCategory) { setSignupError("Choose a category first."); return; }
    const trimmedName = firstName.trim();
    if (selectedCategory !== "extra_plate" && !trimmedName) { setSignupError("Add one first name for a contribution."); return; }
    if (trimmedName.length > 40) { setSignupError("First name must be 40 characters or fewer."); return; }
    if (trimmedName && !/^\p{L}+(?:[-'’]\p{L}+)*$/u.test(trimmedName)) {
      setSignupError("Use one first name only. Letters, a hyphen, or an apostrophe are allowed; spaces and contact details are not.");
      return;
    }
    if (note.length > 120) { setSignupError("Note must be 120 characters or fewer."); return; }
    if (!Number.isInteger(plates) || plates < 1 || plates > 20) { setSignupError("Plates must be a whole number from 1 to 20."); return; }
    setSignupBusy(true);
    try {
      await createSignup(id, { first_name: trimmedName || null, category: selectedCategory, plates, note: note.trim() || null });
      setFirstName(""); setNote(""); setPlates(1); setSelectedCategory(null);
      setSignupMessage(selectedCategory === "extra_plate" ? "Your plate reservation was saved." : "Thank you. Your contribution was added.");
      await refresh();
    } catch (cause) { setSignupError(cause instanceof Error ? cause.message : "Something went wrong. Please try again."); }
    finally { setSignupBusy(false); }
  }
  async function submitReport(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setReportError(""); setReportState("");
    if (!reportReason.trim() || reportReason.trim().length > 500) { setReportError("Please tell us what should be reviewed (up to 500 characters)."); return; }
    setReportBusy(true);
    try { await reportEvent(id, reportReason.trim()); setReportReason(""); setReportState(LIVE_BACKEND ? "Thank you. Our team will review this iftar." : "Thank you. This report was saved locally in this demo only; it was not sent to a team."); }
    catch (cause) { setReportError(cause instanceof Error ? cause.message : "Could not save this report."); }
    finally { setReportBusy(false); }
  }

  if (loading) return <IftarShell><LoadingState /></IftarShell>;
  if (error && !event) return <IftarShell><PageHeading title="Iftar Table" subtitle="A shared meal, coordinated with care." backHref="/iftar" backLabel="Iftar Table" /><Panel><InlineNotice tone="warning">{error}</InlineNotice><button onClick={() => { setLoading(true); void refresh(); }} className="mt-3 min-h-11 text-sm font-semibold underline">Try again</button></Panel></IftarShell>;
  if (!event) return <IftarShell><PageHeading title="Iftar Table" subtitle="A shared meal, coordinated with care." /><Panel><InlineNotice tone="warning">We couldn&apos;t find this iftar. Check the link.</InlineNotice><Link href="/iftar" className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold underline">Return to Iftar Table</Link></Panel></IftarShell>;

  const closed = event.status === "closed";
  const percent = event.headcount ? Math.round(covered / event.headcount * 100) : 0;
  return <IftarShell>
    <PageHeading title={event.title} subtitle="Share food without sharing personal details." backHref="/iftar" backLabel="All iftars" />
    {closed && <div className="mb-5"><InlineNotice>This iftar is closed. JazakAllahu khair to everyone who helped.</InlineNotice></div>}
    {error && <div className="mb-5"><InlineNotice tone="warning">{error} <button onClick={() => void refresh()} className="ml-2 underline">Try again</button></InlineNotice></div>}
    <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
      <div className="space-y-5">
        <Panel>
          <div className="flex min-w-0 flex-wrap gap-x-8 gap-y-4">
            <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted,#5B6070)]">When</p><p className="mt-1 break-words font-medium [overflow-wrap:anywhere]">{new Date(`${event.event_date}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</p><p className="break-words text-sm text-[var(--muted,#5B6070)] [overflow-wrap:anywhere]">{event.event_time}</p></div>
            <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted,#5B6070)]">General area</p><p className="mt-1 break-words font-medium [overflow-wrap:anywhere]">{event.area}</p><p className="text-sm text-[var(--muted,#5B6070)]">Exact address shared privately</p></div>
          </div>
        </Panel>
        <Panel>
          <div className="flex min-w-0 flex-wrap items-end justify-between gap-3"><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent,#946714)]">A little at a time</p><h2 className="mt-1 break-words text-xl font-semibold [overflow-wrap:anywhere]">People covered</h2></div><p className="min-w-0 break-words text-xl font-semibold tabular-nums [overflow-wrap:anywhere]">{covered} of {event.headcount} people covered</p></div>
          <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-[var(--bg,#FAF7F0)]" role="progressbar" aria-label="People covered" aria-valuemin={0} aria-valuemax={event.headcount} aria-valuenow={covered}><div className="h-full rounded-full bg-[var(--success,#2F7D55)] transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${percent}%` }} /></div>
          <p className="mt-2 text-xs leading-5 text-[var(--muted,#5B6070)]">Based on contributed plates. Plate reservations do not add to this count.</p>
        </Panel>
        <div><div className="mb-3 flex min-w-0 flex-wrap items-baseline justify-between gap-2"><h2 className="break-words text-xl font-semibold [overflow-wrap:anywhere]">Needs by category</h2><span className="text-xs text-[var(--muted,#5B6070)]">Names shown as first names only</span></div>
          <div className="grid gap-3 sm:grid-cols-2">
            {IFTAR_CATEGORIES.map((category) => {
              const rows = signups.filter((signup) => signup.category === category.key);
              const isPlate = category.key === "extra_plate";
              return <article key={category.key} className={`min-w-0 rounded-2xl border p-4 ${isPlate ? "border-[var(--accent,#946714)]/40 bg-[var(--accent,#946714)]/5" : "border-[var(--border,#E6E1D6)] bg-[var(--surface,#FFFFFF)]"}`}>
                <div className="flex min-w-0 flex-wrap items-start justify-between gap-2"><h3 className="min-w-0 break-words font-semibold [overflow-wrap:anywhere]">{category.label}</h3><span className="rounded-full bg-[var(--bg,#FAF7F0)] px-2.5 py-1 text-xs text-[var(--muted,#5B6070)]">{rows.length} {rows.length === 1 ? "contribution" : "contributions"}</span></div>
                {isPlate ? <p className="mt-2 break-words text-sm leading-5 text-[var(--muted,#5B6070)] [overflow-wrap:anywhere]">Anyone can take a plate. No questions, no names needed.</p> : <p className="mt-2 min-h-5 break-words text-sm text-[var(--muted,#5B6070)] [overflow-wrap:anywhere]">{rows.length ? rows.map((row) => row.first_name).filter(Boolean).join(", ") : "Nothing here yet."}</p>}
                {rows.some((row) => row.note) && <p className="mt-2 break-words text-xs text-[var(--muted,#5B6070)] [overflow-wrap:anywhere]">{rows.map((row) => row.note).filter(Boolean).join(" · ")}</p>}
                <button type="button" disabled={closed} onClick={() => { setSelectedCategory(category.key); setSignupError(""); setSignupMessage(""); document.getElementById("sign-up-form")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" }); document.getElementById("signup-first-name")?.focus({ preventScroll: true }); }} className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-[var(--border,#E6E1D6)] bg-[var(--surface,#FFFFFF)] px-3 text-sm font-semibold hover:border-[var(--accent,#946714)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent,#946714)] disabled:cursor-not-allowed disabled:opacity-55">{isPlate ? "Reserve a plate" : "+ I'll bring this"}</button>
              </article>;
            })}
          </div>
        </div>
      </div>
      <aside className="space-y-5">
        <Panel id="sign-up-form">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent,#946714)]">Add your part</p>
          <h2 className="mt-1 text-xl font-semibold">{selectedCategory === "extra_plate" ? "Reserve a plate" : "Sign up to bring something"}</h2>
          <p className="mt-2 text-sm leading-5 text-[var(--muted,#5B6070)]">No phone number, email, or exact address is requested.</p>
          {closed ? <div className="mt-4"><InlineNotice>This iftar is closed. JazakAllahu khair to everyone who helped.</InlineNotice></div> : <form className="mt-5 space-y-4" onSubmit={(e) => void submitSignup(e)} noValidate>
            {selectedCategory && <div className="rounded-lg bg-[var(--bg,#FAF7F0)] px-3 py-2 text-sm"><span className="font-medium">Selected:</span> {IFTAR_CATEGORIES.find((item) => item.key === selectedCategory)?.label}<button type="button" onClick={() => setSelectedCategory(null)} className="float-right min-h-11 text-xs font-semibold underline">Change</button></div>}
            <TextInput id="signup-first-name" label={selectedCategory === "extra_plate" ? "First name (optional)" : "First name"} placeholder="First name only" maxLength={40} counter={`${firstName.length}/40`} value={firstName} onChange={(e) => setFirstName(e.target.value)} hint={selectedCategory === "extra_plate" ? "No name is needed to reserve a plate." : "Your first name is the only name shown."} />
            <label className="block space-y-1.5 text-sm font-semibold">Category
              <select value={selectedCategory ?? ""} onChange={(e) => setSelectedCategory((e.target.value || null) as IftarCategory | null)} className="min-h-12 w-full min-w-0 rounded-xl border border-[var(--border,#E6E1D6)] bg-[var(--surface,#FFFFFF)] px-3.5 text-base font-normal focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent,#946714)]">
                <option value="">Choose a category</option>{IFTAR_CATEGORIES.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
              </select>
            </label>
            <TextInput label={selectedCategory === "extra_plate" ? "Plates to reserve" : "Plates"} type="number" min={1} max={20} value={String(plates)} onChange={(e) => setPlates(Number(e.target.value))} />
            <TextArea label="Note (optional)" placeholder="A short note about what you are bringing" hint="Please do not include contact details or an exact address." maxLength={120} value={note} counter={`${note.length}/120`} onChange={(e) => setNote(e.target.value)} rows={3} />
            {signupError && <InlineNotice tone="warning">{signupError}</InlineNotice>}
            {signupMessage && <InlineNotice tone="success">{signupMessage}</InlineNotice>}
            <PrimaryButton type="submit" disabled={signupBusy}>{signupBusy ? "Saving…" : selectedCategory === "extra_plate" ? "Reserve a plate" : "Add my contribution"}</PrimaryButton>
          </form>}
        </Panel>
        <Panel>
          <h2 className="font-semibold">Keep it comfortable</h2><p className="mt-2 text-sm leading-6 text-[var(--muted,#5B6070)]">Share only a general area here. Contact details and exact addresses belong in a private conversation.</p>
          <button type="button" onClick={() => { setReportOpen((value) => !value); setReportError(""); }} className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-[var(--accent,#946714)] underline underline-offset-4">Report this event</button>
          {reportOpen && <form className="mt-3 space-y-3" onSubmit={(e) => void submitReport(e)} noValidate>
            <TextArea label="What should we review?" value={reportReason} maxLength={500} counter={`${reportReason.length}/500`} onChange={(e) => setReportReason(e.target.value)} rows={3} />
            {reportError && <InlineNotice tone="warning">{reportError}</InlineNotice>}
            {reportState && <InlineNotice tone="success">{reportState}</InlineNotice>}
            <PrimaryButton type="submit" disabled={reportBusy}>{reportBusy ? "Saving…" : "Send report"}</PrimaryButton>
            <p className="text-xs leading-5 text-[var(--muted,#5B6070)]">{LIVE_BACKEND ? "Reports go to our small review team. Please do not include personal details." : "Demo only: reports are saved on this device and are not sent to a team."}</p>
          </form>}
        </Panel>
      </aside>
    </div>
    <div className="mt-6 border-t border-[var(--border,#E6E1D6)] pt-5 text-sm text-[var(--muted,#5B6070)]"><Link href="/iftar" className="min-h-11 inline-flex items-center underline underline-offset-4">Back to Iftar Table</Link>{!LIVE_BACKEND && <><span className="mx-2">·</span><span>Sample data · Local-only demo</span></>}</div>
  </IftarShell>;
}
