"use client";
import { useCallback, useEffect, useState } from "react";
import { checkAdminMarker, editEvent, getEvent, listSignups, LIVE_BACKEND, removeSignup, setEventStatus } from "./data";
import type { EventInput, IftarEvent, IftarSignup } from "./types";
import { IftarShell } from "./IftarShell";
import { InlineNotice, LoadingState, PageHeading, Panel, PrimaryButton, SecondaryButton, TextInput } from "./IftarUI";

type EventErrors = Partial<Record<keyof EventInput, string>>;
function localToday(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
function validation(form: EventInput): EventErrors {
  const result: EventErrors = {};
  if (form.title.trim().length < 3 || form.title.trim().length > 80) result.title = "Title must be between 3 and 80 characters.";
  if (!form.event_date || form.event_date < localToday()) result.event_date = "Choose today or a later date.";
  if (!form.event_time.trim() || form.event_time.trim().length > 40) result.event_time = "Enter a time, up to 40 characters.";
  if (form.area.trim().length < 2 || form.area.trim().length > 80) result.area = "Area must be between 2 and 80 characters.";
  if (!Number.isInteger(Number(form.headcount)) || form.headcount < 1 || form.headcount > 500) result.headcount = "Expected people must be a whole number from 1 to 500.";
  return result;
}

export function AdminEventPage({ id, marker }: { id: string; marker?: string }) {
  const [event, setEvent] = useState<IftarEvent | null>(null);
  const [signups, setSignups] = useState<IftarSignup[]>([]);
  const [form, setForm] = useState<EventInput>({ title: "", event_date: "", event_time: "", area: "", headcount: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [errors, setErrors] = useState<EventErrors>({});
  const [busy, setBusy] = useState(false);
  const [today, setToday] = useState("");
  // null while the admin link is being checked.
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const token = marker ?? "";
  const title = LIVE_BACKEND ? "Manage your iftar" : "Admin preview";

  const load = useCallback(async () => {
    setError("");
    try {
      const [found, rows] = await Promise.all([getEvent(id), listSignups(id)]);
      if (!found) { setEvent(null); setError("We couldn't find this iftar. Check the link."); }
      else {
        setEvent(found); setSignups(rows);
        setForm({ title: found.title, event_date: found.event_date, event_time: found.event_time, area: found.area, headcount: found.headcount });
      }
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Something went wrong. Please try again."); }
    finally { setLoading(false); }
  }, [id]);
  useEffect(() => {
    let active = true;
    checkAdminMarker(id, marker)
      .then((ok) => { if (active) setAllowed(ok); })
      .catch(() => { if (active) setAllowed(false); });
    return () => { active = false; };
  }, [id, marker]);
  useEffect(() => {
    if (!allowed) return;
    const initialLoad = window.setTimeout(() => { setToday(localToday()); void load(); }, 0);
    return () => window.clearTimeout(initialLoad);
  }, [allowed, load]);
  if (allowed === null) return <IftarShell><LoadingState label="Checking your admin link…" /></IftarShell>;
  if (!allowed) return <IftarShell><PageHeading title={title} subtitle={LIVE_BACKEND ? "Only the person who created this iftar can manage it." : "This page is a local demo, not a private or authenticated admin area."} backHref={`/iftar/${id}`} backLabel="Public iftar" /><Panel><InlineNotice tone="warning">This admin link is not valid.</InlineNotice><p className="mt-3 text-sm leading-6 text-[var(--muted,#5B6070)]">{LIVE_BACKEND ? "Use the full admin link you saved when you created the iftar." : "A preview marker is used only to demonstrate the admin screen. It does not protect data. Do not treat this as authentication or put private information in the demo."}</p></Panel></IftarShell>;
  if (loading) return <IftarShell><LoadingState label="Loading your iftar…" /></IftarShell>;
  if (error || !event) return <IftarShell><PageHeading title={title} subtitle="Manage this iftar." backHref={`/iftar/${id}`} backLabel="Public iftar" /><Panel><InlineNotice tone="warning">{error || "We couldn't find this iftar. Check the link."}</InlineNotice><button onClick={() => { setLoading(true); void load(); }} className="mt-3 min-h-11 text-sm font-semibold underline">Try again</button></Panel></IftarShell>;

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setSaveMessage("");
    const found = validation(form); setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try { const next = await editEvent(id, { ...form, title: form.title.trim(), area: form.area.trim(), event_time: form.event_time.trim() }, token); setEvent(next); setSaveMessage(LIVE_BACKEND ? "Event details saved." : "Event details saved on this device."); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save changes."); }
    finally { setBusy(false); }
  }
  async function toggleStatus() {
    if (!event) return;
    setBusy(true); setError("");
    try { setEvent(await setEventStatus(id, event.status === "open" ? "closed" : "open", token)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update event status."); }
    finally { setBusy(false); }
  }
  async function deleteSignup(signup: IftarSignup) {
    if (!window.confirm(`Remove ${signup.first_name || "this"} sign-up?`)) return;
    try { await removeSignup(signup.id, token); setSignups((rows) => rows.filter((row) => row.id !== signup.id)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not remove this sign-up."); }
  }

  return <IftarShell>
    <PageHeading title={title} subtitle={event.title} backHref={`/iftar/${id}`} backLabel="Public iftar" />
    <div className="mb-5"><InlineNotice tone="warning">{LIVE_BACKEND ? <><strong>Keep this link private.</strong> Anyone with it can edit or close this iftar. Everything on the public page is visible to anyone with that link.</> : <><strong>Preview only — not authentication.</strong> This demo marker is visible in browser code and does not make event information private. Do not add personal or sensitive details.</>}</InlineNotice></div>
    {error && <div className="mb-4"><InlineNotice tone="warning">{error}</InlineNotice></div>}
    <div className="grid gap-5 lg:grid-cols-[1fr_0.9fr]">
      <Panel>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent,#946714)]">Event settings</p><h2 className="mt-1 break-words text-xl font-semibold [overflow-wrap:anywhere]">Edit details</h2></div><span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${event.status === "open" ? "bg-[var(--success,#2F7D55)]/10 text-[var(--success,#2F7D55)]" : "bg-[var(--bg,#FAF7F0)] text-[var(--muted,#5B6070)]"}`}>{event.status === "open" ? "Open" : "Closed"}</span></div>
        <form onSubmit={(e) => void save(e)} className="space-y-4" noValidate>
          <TextInput label="Title" value={form.title} maxLength={80} counter={`${form.title.length}/80`} error={errors.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <div className="grid gap-4 sm:grid-cols-2"><TextInput label="Date" type="date" min={today || undefined} value={form.event_date} error={errors.event_date} onChange={(e) => setForm({ ...form, event_date: e.target.value })} /><TextInput label="Time" value={form.event_time} maxLength={40} counter={`${form.event_time.length}/40`} error={errors.event_time} onChange={(e) => setForm({ ...form, event_time: e.target.value })} /></div>
          <TextInput label="Area" value={form.area} maxLength={80} counter={`${form.area.length}/80`} hint="General area only. Share the exact address privately." error={errors.area} onChange={(e) => setForm({ ...form, area: e.target.value })} />
          <TextInput label="Expected people" type="number" min={1} max={500} value={String(form.headcount)} error={errors.headcount} onChange={(e) => setForm({ ...form, headcount: Number(e.target.value) })} />
          {saveMessage && <InlineNotice tone="success">{saveMessage}</InlineNotice>}
          <div className="flex flex-wrap gap-3"><PrimaryButton type="submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}</PrimaryButton><SecondaryButton type="button" disabled={busy} onClick={() => void toggleStatus()}>{event.status === "open" ? "Close event" : "Reopen event"}</SecondaryButton></div>
        </form>
      </Panel>
      <Panel>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent,#946714)]">Neighbour sign-ups</p><h2 className="mt-1 break-words text-xl font-semibold [overflow-wrap:anywhere]">Contributions</h2>
        {signups.length === 0 ? <div className="mt-5 rounded-xl border border-dashed border-[var(--border,#E6E1D6)] p-5 text-center"><p className="font-medium">No sign-ups yet.</p><p className="mt-1 text-sm text-[var(--muted,#5B6070)]">They will appear here when neighbours add a contribution.</p></div> : <ul className="mt-4 divide-y divide-[var(--border,#E6E1D6)]">{signups.map((signup) => <li key={signup.id} className="flex min-w-0 items-start justify-between gap-3 py-4 first:pt-0"><div className="min-w-0"><p className="break-words font-medium [overflow-wrap:anywhere]">{signup.first_name || "No name"} <span className="font-normal text-[var(--muted,#5B6070)]">· {signup.plates} {signup.plates === 1 ? "plate" : "plates"}</span></p><p className="mt-1 text-sm text-[var(--muted,#5B6070)]">{signup.category.replace("_", " ")}</p>{signup.note && <p className="mt-1 break-words text-sm [overflow-wrap:anywhere]">{signup.note}</p>}</div><button type="button" onClick={() => void deleteSignup(signup)} className="min-h-11 shrink-0 rounded-lg px-2 text-sm font-semibold text-[var(--danger,#B3261E)] underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--danger,#B3261E)]">Remove</button></li>)}</ul>}
        <p className="mt-4 border-t border-[var(--border,#E6E1D6)] pt-4 text-xs leading-5 text-[var(--muted,#5B6070)]">{LIVE_BACKEND ? "Changes are saved for everyone straight away." : "Demo controls change local sample data only. This is not a real private admin area."}</p>
      </Panel>
    </div>
  </IftarShell>;
}
