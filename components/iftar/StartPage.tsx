"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { listEvents } from "./data";
import type { IftarEvent } from "./types";
import { IftarShell } from "./IftarShell";
import { OpenEventLink } from "./OpenEventLink";
import { InlineNotice, LoadingState, PageHeading, Panel } from "./IftarUI";

export function StartPage() {
  const [events, setEvents] = useState<IftarEvent[] | null>(null);
  const [error, setError] = useState("");
  async function load() {
    setError("");
    setEvents(null);
    try { setEvents(await listEvents()); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Something went wrong."); }
  }
  useEffect(() => {
    let active = true;
    listEvents().then((rows) => { if (active) setEvents(rows); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Something went wrong."); });
    return () => { active = false; };
  }, []);
  return <IftarShell>
    <PageHeading title="Iftar Table" subtitle="Share iftar so no one eats alone." />
    <div className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
      <Panel className="relative overflow-hidden">
        <div aria-hidden="true" className="absolute -right-8 -top-10 size-48 rounded-full border-[28px] border-[var(--accent,#946714)]/10" />
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent,#946714)]">A table for the neighbourhood</p>
        <h2 className="max-w-lg break-words text-2xl font-semibold leading-tight tracking-[-0.03em] [overflow-wrap:anywhere] sm:text-3xl">A meal is better when it is shared.</h2>
        <p className="mt-3 max-w-lg leading-7 text-[var(--muted,#5B6070)]">Bring a dish, find a place to gather, and let neighbours coordinate without sharing private details.</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link href="/iftar/new" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--accent,#946714)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-contrast,#FFFFFF)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text,#1E2230)]">Start an iftar</Link>
          <Link href="#open-an-iftar" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--border,#E6E1D6)] px-4 py-2.5 text-sm font-semibold hover:bg-[var(--bg,#FAF7F0)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent,#946714)]">Have a link? Open it</Link>
        </div>
      </Panel>
      <Panel>
        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted,#5B6070)]">Three simple steps</p>
        <ol className="space-y-4">
          {[["01", "Create", "Add a time, a general area, and what is needed."], ["02", "Share the link", "Invite neighbours without posting an exact address."], ["03", "See who brings what", "Coordinate dishes and extra plates together."]].map(([number, title, detail]) => <li key={number} className="flex gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--bg,#FAF7F0)] text-xs font-semibold text-[var(--accent,#946714)]">{number}</span>
            <div><h3 className="font-semibold">{title}</h3><p className="mt-1 text-sm leading-5 text-[var(--muted,#5B6070)]">{detail}</p></div>
          </li>)}
        </ol>
      </Panel>
    </div>
    <div id="open-an-iftar" className="mt-9">
      <Panel className="mb-6">
        <h2 className="text-xl font-semibold">Have a link? Open it</h2>
        <OpenEventLink />
      </Panel>
      <div className="mb-4 flex items-end justify-between gap-4">
        <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent,#946714)]">Shared tables</p><h2 className="mt-1 break-words text-xl font-semibold [overflow-wrap:anywhere]">Find an iftar</h2></div>
        <Link href="/iftar/new" className="inline-flex min-h-11 shrink-0 items-center text-sm font-semibold text-[var(--accent,#946714)] underline underline-offset-4">Start one</Link>
      </div>
      {error ? <Panel><InlineNotice tone="warning">{error}</InlineNotice><button onClick={() => void load()} className="mt-3 min-h-11 text-sm font-semibold underline">Try again</button></Panel>
        : events === null ? <Panel><LoadingState label="Loading shared iftars…" /></Panel>
          : events.filter((event) => event.status === "open").length === 0
            ? <Panel><p className="font-semibold">No open iftars just yet.</p><p className="mt-1 text-sm text-[var(--muted,#5B6070)]">Start a table whenever you are ready.</p><Link href="/iftar/new" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-[var(--accent,#946714)] px-4 font-semibold text-[var(--accent-contrast,#FFFFFF)]">Start an iftar</Link></Panel>
            : <div className="grid gap-4 md:grid-cols-2">
              {events.filter((event) => event.status === "open").map((event) => <Link key={event.id} href={`/iftar/${event.id}`} className="group min-w-0 rounded-2xl border border-[var(--border,#E6E1D6)] bg-[var(--surface,#FFFFFF)] p-5 transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent,#946714)]">
                <div className="flex min-w-0 flex-wrap items-start justify-between gap-3"><h3 className="min-w-0 break-words text-lg font-semibold [overflow-wrap:anywhere] group-hover:text-[var(--accent,#946714)]">{event.title}</h3><span className="shrink-0 rounded-full bg-[var(--success,#2F7D55)]/10 px-3 py-1 text-xs font-medium text-[var(--success,#2F7D55)]">Open</span></div>
                <p className="mt-3 break-words text-sm text-[var(--muted,#5B6070)] [overflow-wrap:anywhere]">{new Date(`${event.event_date}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })} · {event.event_time}</p>
                <p className="mt-1 break-words text-sm text-[var(--muted,#5B6070)] [overflow-wrap:anywhere]">{event.area}</p>
                <p className="mt-4 text-sm font-medium">For {event.headcount} people <span aria-hidden="true" className="ml-1 text-[var(--accent,#946714)]">→</span></p>
              </Link>)}
            </div>}
    </div>
    <div className="mt-7"><InlineNotice>General area only. Share an exact address privately, never on a public event page.</InlineNotice></div>
  </IftarShell>;
}
