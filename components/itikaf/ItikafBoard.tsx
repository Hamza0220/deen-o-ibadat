"use client";

import { useEffect, useId, useMemo, useState, useSyncExternalStore } from "react";
import { BuildingsIcon, MagnifyingGlassIcon, PlusIcon, UserIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { EXPECTED_FIRST_NIGHT, firstNight, subscribeTaraweehStart } from "@/lib/ramadan";

/**
 * The I'tikaf board: a mosque tells people it hosts I'tikaf, and an adult says they are sitting in I'tikaf, so
 * people near them can find a place and be encouraged. Only a mosque name, a general area, an optional first name
 * and dates are shared. Children never post here. The person who posts keeps a key on this device to take their
 * listing down; the server stores only a hash of it.
 */

type Listing = {
  id: string;
  kind: "mosque" | "sitting";
  mosque: string;
  area: string;
  first_name: string | null;
  start_date: string;
  end_date: string;
  note: string | null;
};

const MINE_KEY = "dio:v1:itikaf-mine";
const MINE_EVENT = "dio-itikaf-mine-change";

type Mine = { id: string; token: string }[];

function subscribeMine(onChange: () => void) {
  window.addEventListener(MINE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(MINE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
const readMineRaw = () => {
  try {
    return window.localStorage.getItem(MINE_KEY) ?? "";
  } catch {
    return "";
  }
};
function saveMine(next: Mine) {
  try {
    window.localStorage.setItem(MINE_KEY, JSON.stringify(next));
  } catch {
    // Storage blocked: the listing stays up, it just cannot be taken down from this browser.
  }
  window.dispatchEvent(new Event(MINE_EVENT));
}

const dayFmt = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const range = (a: string, b: string) =>
  a === b ? dayFmt.format(new Date(`${a}T00:00:00Z`)) : `${dayFmt.format(new Date(`${a}T00:00:00Z`))} to ${dayFmt.format(new Date(`${b}T00:00:00Z`))}`;

const iso = (d: Date) => d.toISOString().slice(0, 10);

const FIELD =
  "neu-inset min-h-12 w-full min-w-0 px-3.5 text-base placeholder:text-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function ItikafBoard() {
  const startIso = useSyncExternalStore(subscribeTaraweehStart, firstNight, () => EXPECTED_FIRST_NIGHT);
  const mineRaw = useSyncExternalStore(subscribeMine, readMineRaw, () => "");
  const mine = useMemo<Mine>(() => {
    try {
      const parsed = JSON.parse(mineRaw || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [mineRaw]);

  const [area, setArea] = useState("");
  const [query, setQuery] = useState("");
  const [listings, setListings] = useState<Listing[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/itikaf/listings?area=${encodeURIComponent(query)}`, { signal: controller.signal })
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(res.status === 503 ? "off" : body?.error?.message ?? "error");
        setListings(body.listings);
        setProblem(null);
      })
      .catch((error: Error) => {
        if (error.name === "AbortError") return;
        setListings([]);
        setProblem(error.message === "off" ? "off" : "The board could not be loaded. Please try again.");
      });
    return () => controller.abort();
  }, [query, version]);

  const mosques = listings?.filter((l) => l.kind === "mosque") ?? [];
  const sitting = listings?.filter((l) => l.kind === "sitting") ?? [];

  // The form
  const defaultStart = iso(new Date(Date.parse(`${startIso}T00:00:00Z`) + 20 * 86_400_000));
  const defaultEnd = iso(new Date(Date.parse(`${startIso}T00:00:00Z`) + 29 * 86_400_000));
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<"mosque" | "sitting">("sitting");
  const [form, setForm] = useState({ mosque: "", area: "", first_name: "", start_date: "", end_date: "", note: "" });
  const [adult, setAdult] = useState(false);
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const set = (key: keyof typeof form) => (value: string) => setForm((old) => ({ ...old, [key]: value }));
  const formId = useId();

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSending(true);
    setFormError(null);
    try {
      const res = await fetch("/api/itikaf/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          mosque: form.mosque,
          area: form.area,
          first_name: kind === "sitting" ? form.first_name : "",
          start_date: form.start_date || defaultStart,
          end_date: form.end_date || defaultEnd,
          note: form.note,
          adult,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setFormError(res.status === 503 ? "The live board is not switched on yet." : (body?.error?.message ?? "Please check the details."));
        return;
      }
      saveMine([...mine, { id: body.listing.id, token: body.token }]);
      setForm({ mosque: "", area: "", first_name: "", start_date: "", end_date: "", note: "" });
      setAdult(false);
      setOpen(false);
      setVersion((v) => v + 1);
    } catch {
      setFormError("Please check your connection and try again.");
    } finally {
      setSending(false);
    }
  }

  async function takeDown(id: string) {
    const key = mine.find((m) => m.id === id);
    if (!key) return;
    const res = await fetch(`/api/itikaf/listings/${id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: key.token }),
    });
    if (res.ok) {
      saveMine(mine.filter((m) => m.id !== id));
      setVersion((v) => v + 1);
    }
  }

  function card(l: Listing) {
    const own = mine.some((m) => m.id === l.id);
    return (
      <li key={l.id} className="neu-raised-sm flex flex-col gap-1.5 p-4">
        <div className="flex items-start gap-3">
          <span className="neu-raised-sm grid size-10 shrink-0 place-items-center text-accent" aria-hidden>
            {l.kind === "mosque" ? <BuildingsIcon size={20} weight="light" /> : <UserIcon size={20} weight="light" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="break-words font-semibold">
              {l.kind === "sitting" ? (l.first_name ?? "Someone") : l.mosque}
              {l.kind === "sitting" && <span className="font-normal text-muted"> is sitting at {l.mosque}</span>}
            </p>
            <p className="text-sm text-muted">{l.area}</p>
          </div>
        </div>
        <p className="text-sm tabular-nums">{range(l.start_date, l.end_date)}</p>
        {l.note && <p className="break-words text-sm leading-6">{l.note}</p>}
        {own && (
          <button
            type="button"
            onClick={() => takeDown(l.id)}
            className="neu-raised-sm neu-press mt-1 min-h-11 self-start rounded-full px-4 text-sm font-semibold"
          >
            Take mine down
          </button>
        )}
      </li>
    );
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end gap-3">
        <form
          className="min-w-0 flex-1 basis-64"
          onSubmit={(e) => {
            e.preventDefault();
            setQuery(area.trim());
          }}
        >
          <label htmlFor={`${formId}-area`} className="mb-1.5 block text-sm font-semibold">
            Find I&apos;tikaf near you{" "}
            <span lang="ur" className="urdu-text font-normal text-muted">
              اپنے علاقے میں تلاش کریں
            </span>
          </label>
          <div className="flex gap-2">
            <input
              id={`${formId}-area`}
              type="search"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="Your area or city, e.g. Gulshan, Lahore"
              className={FIELD}
              autoComplete="off"
            />
            <button type="submit" aria-label="Search" className="metal-gold grid size-12 shrink-0 place-items-center rounded-[var(--radius-control)]">
              <MagnifyingGlassIcon size={22} aria-hidden />
            </button>
          </div>
        </form>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="neu-raised-sm neu-press inline-flex min-h-12 items-center gap-2 rounded-full px-5 font-semibold"
        >
          <PlusIcon size={18} aria-hidden />
          Add yours
          <span lang="ur" className="urdu-text font-normal">
            اپنا اندراج
          </span>
        </button>
      </div>

      {open && (
        <form onSubmit={submit} className="neu-raised grid gap-4 p-5 sm:p-7" aria-label="Add your I'tikaf">
          <div role="radiogroup" aria-label="What are you adding" className="flex flex-wrap gap-2">
            {(
              [
                ["sitting", "I am sitting in I'tikaf"],
                ["mosque", "Our mosque hosts I'tikaf"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={kind === value}
                onClick={() => setKind(value)}
                className={cn(
                  "min-h-11 rounded-full px-4 text-sm font-semibold",
                  kind === value ? "metal-gold" : "neu-raised-sm neu-press",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-semibold">
              Mosque name
              <input className={FIELD} value={form.mosque} onChange={(e) => set("mosque")(e.target.value)} required minLength={3} maxLength={80} />
            </label>
            <label className="grid gap-1.5 text-sm font-semibold">
              Area or city
              <input className={FIELD} value={form.area} onChange={(e) => set("area")(e.target.value)} required minLength={2} maxLength={80} />
            </label>
            {kind === "sitting" && (
              <label className="grid gap-1.5 text-sm font-semibold">
                Your first name (optional)
                <input className={FIELD} value={form.first_name} onChange={(e) => set("first_name")(e.target.value)} maxLength={40} autoComplete="off" />
              </label>
            )}
            <label className="grid gap-1.5 text-sm font-semibold">
              First day
              <input type="date" className={FIELD} value={form.start_date || defaultStart} onChange={(e) => set("start_date")(e.target.value)} />
            </label>
            <label className="grid gap-1.5 text-sm font-semibold">
              Last day
              <input type="date" className={FIELD} value={form.end_date || defaultEnd} onChange={(e) => set("end_date")(e.target.value)} />
            </label>
          </div>
          <label className="grid gap-1.5 text-sm font-semibold">
            A short note (optional)
            <input className={FIELD} value={form.note} onChange={(e) => set("note")(e.target.value)} maxLength={120} placeholder="e.g. Women's section available" />
          </label>
          <label className="flex items-start gap-3 text-sm leading-6">
            <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="mt-1 size-5 shrink-0 accent-[var(--accent)]" required />
            <span>
              I am an adult, and I am sharing only a mosque name, a general area and, if I wish, my first name. No phone
              number or street address.
            </span>
          </label>
          {formError && (
            <p role="alert" className="text-sm font-semibold text-[#b3261e]">
              {formError}
            </p>
          )}
          <button type="submit" disabled={sending} className="metal-gold min-h-12 self-start rounded-full px-7 font-semibold disabled:opacity-60">
            {sending ? "Adding…" : "Add to the board"}
          </button>
        </form>
      )}

      {problem === "off" ? (
        <p className="neu-inset p-6 text-sm leading-6 text-muted">
          The live board is not switched on in this copy of the app yet. When it is, the mosques and the people sitting
          in I&apos;tikaf near you will appear here.
        </p>
      ) : listings === null ? (
        <div className="neu-raised h-40 motion-safe:animate-pulse" aria-label="Loading" />
      ) : problem ? (
        <p className="neu-inset p-6 text-sm text-muted">{problem}</p>
      ) : listings.length === 0 ? (
        <p className="neu-inset p-6 text-sm leading-6 text-muted">
          Nobody has added I&apos;tikaf {query ? `near “${query}”` : ""} yet. Be the first: add your mosque, or yourself.
        </p>
      ) : (
        <>
          <p className="text-sm font-semibold text-accent" aria-live="polite">
            {sitting.length} {sitting.length === 1 ? "person" : "people"} sitting · {mosques.length}{" "}
            {mosques.length === 1 ? "mosque" : "mosques"} hosting
            {query ? ` · near “${query}”` : ""}
          </p>
          <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
            <section aria-label="Mosques hosting I'tikaf">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-accent">Mosques hosting</h3>
              <ul className="grid gap-3">{mosques.map(card)}</ul>
            </section>
            <section aria-label="People sitting in I'tikaf">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-accent">People sitting</h3>
              <ul className="grid gap-3">{sitting.map(card)}</ul>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
