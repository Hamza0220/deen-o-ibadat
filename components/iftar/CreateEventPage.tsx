"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createEvent, LIVE_BACKEND } from "./data";
import { IftarShell } from "./IftarShell";
import { InlineNotice, PageHeading, Panel, PrimaryButton, SecondaryButton, TextInput } from "./IftarUI";
import type { EventInput } from "./types";

const empty: EventInput = { title: "", event_date: "", event_time: "", area: "", headcount: 20 };
type EventErrors = Partial<Record<keyof EventInput, string>>;

function localToday(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function validateEvent(value: EventInput): EventErrors {
  const errors: EventErrors = {};
  const title = value.title.trim();
  const area = value.area.trim();
  if (title.length < 3 || title.length > 80) errors.title = "Title must be between 3 and 80 characters.";
  if (!value.event_date || value.event_date < localToday()) errors.event_date = "Choose today or a later date.";
  if (!value.event_time.trim() || value.event_time.trim().length > 40) errors.event_time = "Enter a time, up to 40 characters.";
  if (area.length < 2 || area.length > 80) errors.area = "Area must be between 2 and 80 characters.";
  if (!Number.isInteger(Number(value.headcount)) || Number(value.headcount) < 1 || Number(value.headcount) > 500) errors.headcount = "Expected people must be a whole number from 1 to 500.";
  return errors;
}

export function CreateEventPage() {
  const [form, setForm] = useState<EventInput>(empty);
  const [errors, setErrors] = useState<EventErrors>({});
  const [pageError, setPageError] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ id: string; marker: string } | null>(null);
  const [copied, setCopied] = useState("");
  const [today, setToday] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setToday(localToday()), 0);
    return () => window.clearTimeout(timer);
  }, []);
  const publicUrl = created ? `${typeof window !== "undefined" ? window.location.origin : ""}/iftar/${created.id}` : "";
  const adminUrl = created ? `${publicUrl}/admin?token=${encodeURIComponent(created.marker)}` : "";

  function change(field: keyof EventInput, value: string) {
    setForm((current) => ({ ...current, [field]: field === "headcount" ? Number(value) : value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }
  async function copy(label: string, value: string) {
    try { await navigator.clipboard.writeText(value); setCopied(`${label} copied.`); }
    catch { setCopied("Copy is unavailable in this browser. Select and copy the link."); }
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateEvent(form);
    setErrors(found);
    setPageError("");
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const result = await createEvent({ ...form, title: form.title.trim(), area: form.area.trim(), event_time: form.event_time.trim() });
      setCreated({ id: result.event.id, marker: result.previewMarker });
    } catch (cause) { setPageError(cause instanceof Error ? cause.message : "Something went wrong. Please try again."); }
    finally { setBusy(false); }
  }

  return <IftarShell>
    <PageHeading title={created ? "Your iftar is ready" : "Start an iftar"} subtitle={created ? "Share the public page with neighbours. Keep the admin link private." : "A few details help neighbours know when and where to gather."} backHref="/iftar" backLabel="Iftar Table" />
    {created ? <div className="max-w-2xl space-y-5">
      <Panel><div className="mb-5 flex size-11 items-center justify-center rounded-full bg-[var(--success,#2F7D55)]/10 text-lg font-semibold text-[var(--success,#2F7D55)]" aria-hidden="true">✓</div>
        <h2 className="min-w-0 break-words text-xl font-semibold [overflow-wrap:anywhere]">{form.title}</h2><p className="mt-1 break-words text-sm text-[var(--muted,#5B6070)] [overflow-wrap:anywhere]">{form.event_date} · {form.event_time} · {form.area}</p>
        <div className="mt-6 border-t border-[var(--border,#E6E1D6)] pt-5"><p className="font-semibold">Public link</p><p className="mt-1 break-all text-sm text-[var(--muted,#5B6070)]">{publicUrl}</p><div className="mt-3 flex flex-wrap gap-2"><SecondaryButton onClick={() => void copy("Public link", publicUrl)}>Copy link</SecondaryButton><SecondaryButton onClick={() => {
          if (navigator.share) void navigator.share({ title: form.title, url: publicUrl }).catch(() => undefined);
          else void copy("Public link", publicUrl);
        }}>Share</SecondaryButton><Link href={`/iftar/${created.id}`} className="inline-flex min-h-11 items-center px-3 text-sm font-semibold text-[var(--accent,#946714)] underline underline-offset-4">Open public page</Link></div></div>
      </Panel>
      <Panel><p className="font-semibold">{LIVE_BACKEND ? "Your private admin link" : "Admin preview link"}</p><p className="mt-1 break-all text-sm text-[var(--muted,#5B6070)]">{adminUrl}</p><div className="mt-3"><SecondaryButton onClick={() => void copy("Admin preview link", adminUrl)}>Copy admin link</SecondaryButton></div>
        <div className="mt-4"><InlineNotice tone="warning"><strong>Keep this private. Anyone with this link can edit or close the event.</strong> {LIVE_BACKEND ? "Save it now: it is shown only once and cannot be recovered." : "This is a browser-only demo marker, not real authentication. Do not use private information."}</InlineNotice></div>
      </Panel>
      <p aria-live="polite" className="text-sm text-[var(--muted,#5B6070)]">{copied}</p>
    </div> : <Panel className="max-w-2xl">
      <form onSubmit={(event) => void submit(event)} noValidate className="space-y-5">
        {pageError && <InlineNotice tone="warning">{pageError}</InlineNotice>}
        <TextInput label="Title" placeholder="Friday iftar at Masjid Noor" value={form.title} maxLength={80} counter={`${form.title.length}/80`} error={errors.title} onChange={(event) => change("title", event.target.value)} />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextInput label="Date" type="date" min={today || undefined} value={form.event_date} error={errors.event_date} onChange={(event) => change("event_date", event.target.value)} />
          <TextInput label="Time" placeholder="Maghrib, about 6:05 PM" value={form.event_time} maxLength={40} counter={`${form.event_time.length}/40`} error={errors.event_time} onChange={(event) => change("event_time", event.target.value)} />
        </div>
        <TextInput label="Area" placeholder="Gulshan Block 5" value={form.area} maxLength={80} counter={`${form.area.length}/80`} hint="General area only, e.g. 'Gulshan Block 5'. Share the exact address privately." error={errors.area} onChange={(event) => change("area", event.target.value)} />
        <TextInput label="Expected people" type="number" min={1} max={500} value={String(form.headcount)} error={errors.headcount} onChange={(event) => change("headcount", event.target.value)} />
        <div className="flex flex-col gap-3 border-t border-[var(--border,#E6E1D6)] pt-5 sm:flex-row sm:items-center">
          <PrimaryButton type="submit" disabled={busy}>{busy ? "Creating…" : "Create iftar"}</PrimaryButton>
          <Link href="/iftar" className="inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-sm font-semibold text-[var(--muted,#5B6070)] hover:bg-[var(--bg,#FAF7F0)]">Cancel</Link>
        </div>
        <p className="text-xs leading-5 text-[var(--muted,#5B6070)]">{LIVE_BACKEND ? "Visible to anyone with the link. Use a general area only, never an exact address." : "Sample data · Local-only demo · No real authentication"}</p>
      </form>
    </Panel>}
  </IftarShell>;
}
