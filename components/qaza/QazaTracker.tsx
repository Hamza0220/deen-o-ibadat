"use client";

import { useState, useSyncExternalStore } from "react";
import { ArrowDownIcon, CheckIcon, LockSimpleIcon, MinusIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { hijriOf, readHijriOffset, todayUtc } from "@/lib/hijri";
import { activeProfile, readProfiles, serverProfiles, subscribeProfiles } from "@/lib/profiles";
import {
  REASONS,
  addFromTracker,
  addMissed,
  readQaza,
  removeEntry,
  serverQaza,
  setReason,
  subscribeQaza,
  summary,
  toggleMadeUp,
  trackerMissed,
  type ReasonId,
} from "@/lib/qaza";

/**
 * The list of missed Ramadan fasts still to make up: add the days missed (and, privately, why), tick each one off
 * as it is made up, and see how many are left. On this device only, per grown-up profile.
 */

const noop = () => () => {};
const TEAL = "#14a39a";

/** The last Ramadan that has begun, in Hijri years (Ramadan is month 9). Client only. */
function latestRamadan(): number {
  const h = hijriOf(todayUtc(), readHijriOffset());
  return h.month >= 9 ? h.year : h.year - 1;
}

const yearLabel = (year: number) => (year === 0 ? "An older Ramadan" : `Ramadan ${year} AH`);
const reasonOf = (id: ReasonId) => REASONS.find((r) => r.id === id) ?? REASONS[REASONS.length - 1];

export function QazaTracker() {
  const state = useSyncExternalStore(subscribeQaza, readQaza, serverQaza);
  const profiles = useSyncExternalStore(subscribeProfiles, readProfiles, serverProfiles);
  const latest = useSyncExternalStore(noop, latestRamadan, () => null);
  const [year, setYear] = useState<number | null>(null);
  const [reason, setReasonPick] = useState<ReasonId>("illness");
  const [count, setCount] = useState(1);
  const [confirm, setConfirm] = useState<string | null>(null);

  if (!state || latest === null) return <div className="neu-raised h-96 motion-safe:animate-pulse" aria-label="Loading" />;

  const { total, done, left, groups } = summary(state);
  const fromTracker = trackerMissed(state);
  const trackerCount = fromTracker.reduce((n, g) => n + g.days.length, 0);
  const pickedYear = year ?? latest;
  const yearChoices = [latest, latest - 1, latest - 2, latest - 3, 0];
  const owner = activeProfile(profiles);
  const percent = total ? Math.round((done / total) * 100) : 0;

  return (
    <div className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] 2xl:items-start">
      <div className="grid gap-6">
        {/* How many are left */}
        <section aria-labelledby="left-title" className="neu-raised p-6 sm:p-8">
          <h2 id="left-title" className="text-sm font-semibold uppercase tracking-[0.18em] text-muted">
            {owner?.kind === "adult" ? `${owner.name}'s fasts to make up` : "Fasts to make up"}
          </h2>
          {total === 0 ? (
            <p className="mt-3 text-lg">
              Nothing to make up on this list. If you missed fasts in Ramadan, add them below and tick each one off as
              you keep it.
            </p>
          ) : (
            <>
              <p className="mt-2 flex flex-wrap items-baseline gap-x-3">
                <span className="font-display-tight text-6xl font-semibold tabular-nums" style={{ color: TEAL }}>
                  {left}
                </span>
                <span className="text-lg font-semibold">{left === 1 ? "fast left" : "fasts left"}</span>
                <span lang="ur" dir="rtl" className="urdu-text text-lg text-muted">
                  باقی روزے
                </span>
              </p>
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={done}
                aria-label={`${done} of ${total} made up`}
                className="neu-inset mt-4 h-4 overflow-hidden rounded-full"
              >
                <div className="h-full rounded-full transition-[width]" style={{ width: `${percent}%`, background: TEAL }} />
              </div>
              <p className="mt-2 text-sm font-semibold">
                {done} of {total} made up
                {left === 0 && " · Alhamdulillah, all made up."}
              </p>
            </>
          )}
          <p className="mt-4 flex items-start gap-2 text-sm leading-6 text-muted">
            <LockSimpleIcon size={18} weight="duotone" className="mt-0.5 shrink-0" aria-hidden />
            <span>
              This list and the reasons stay on this device, for you alone. Nothing is sent anywhere.
              {profiles?.profiles.some((p) => p.kind === "adult") && " Each grown-up profile has its own list."}
            </span>
          </p>
        </section>

        {/* From the Ramadan tracker */}
        {trackerCount > 0 && (
          <section aria-labelledby="tracker-title" className="neu-raised p-6">
            <h2 id="tracker-title" className="font-semibold">
              From your Ramadan tracker
            </h2>
            <p className="mt-1 text-sm text-muted">
              You marked {trackerCount} {trackerCount === 1 ? "day" : "days"} as missed (
              {fromTracker.map((g) => `${g.year} AH: day ${g.days.join(", ")}`).join("; ")}).
            </p>
            <button
              type="button"
              onClick={addFromTracker}
              className="metal-gold mt-4 inline-flex min-h-12 items-center gap-2 rounded-[var(--radius-control)] px-5 text-sm font-semibold"
            >
              <ArrowDownIcon size={18} weight="bold" aria-hidden />
              Add {trackerCount === 1 ? "it" : "them"} to this list
            </button>
          </section>
        )}

        {/* Add missed fasts */}
        <section aria-labelledby="add-title" className="neu-raised p-6 sm:p-8">
          <h2 id="add-title" className="font-display-tight text-2xl font-semibold">
            Add missed fasts{" "}
            <span lang="ur" dir="rtl" className="urdu-text text-xl font-normal text-muted">
              قضا روزے لکھیں
            </span>
          </h2>

          <fieldset className="mt-5">
            <legend className="text-sm font-semibold">Which Ramadan</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {yearChoices.map((y) => (
                <button
                  key={y}
                  type="button"
                  aria-pressed={pickedYear === y}
                  onClick={() => setYear(y)}
                  className={cn(
                    "min-h-11 rounded-[var(--radius-control)] px-4 text-sm font-semibold",
                    pickedYear === y ? "metal-gold" : "neu-raised-sm neu-press",
                  )}
                >
                  {y === 0 ? "Older" : `${y} AH`}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-5">
            <legend className="text-sm font-semibold">Why (only you see this)</legend>
            <div className="mt-2 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
              {REASONS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  aria-pressed={reason === r.id}
                  onClick={() => setReasonPick(r.id)}
                  className={cn(
                    "flex min-h-12 items-center gap-2 rounded-[var(--radius-control)] px-3 text-left text-sm font-semibold",
                    reason === r.id ? "metal-gold" : "neu-raised-sm neu-press",
                  )}
                >
                  <span className="size-3 shrink-0 rounded-full" style={{ background: r.color }} aria-hidden />
                  <span className="min-w-0 flex-1">{r.en}</span>
                  <span lang="ur" className="urdu-text font-normal">
                    {r.ur}
                  </span>
                </button>
              ))}
            </div>
          </fieldset>

          <div className="mt-5">
            <p id="count-label" className="text-sm font-semibold">
              How many days
            </p>
            <div className="mt-2 flex items-center gap-3" role="group" aria-labelledby="count-label">
              <button
                type="button"
                onClick={() => setCount((c) => Math.max(1, c - 1))}
                disabled={count <= 1}
                aria-label="One day fewer"
                className="neu-raised-sm neu-press grid size-12 place-items-center rounded-full disabled:opacity-40"
              >
                <MinusIcon size={20} weight="bold" aria-hidden />
              </button>
              <output aria-live="polite" className="min-w-12 text-center text-3xl font-semibold tabular-nums">
                {count}
              </output>
              <button
                type="button"
                onClick={() => setCount((c) => Math.min(30, c + 1))}
                disabled={count >= 30}
                aria-label="One day more"
                className="neu-raised-sm neu-press grid size-12 place-items-center rounded-full disabled:opacity-40"
              >
                <PlusIcon size={20} weight="bold" aria-hidden />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              addMissed(pickedYear, reason, count);
              setCount(1);
            }}
            className="metal-gold mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-control)] px-5 font-semibold sm:w-auto"
          >
            <PlusIcon size={18} weight="bold" aria-hidden />
            Add {count} {count === 1 ? "day" : "days"} · {yearLabel(pickedYear)}
          </button>
        </section>
      </div>

      {/* The list, by Ramadan */}
      <section aria-labelledby="list-title" className="neu-raised p-6 sm:p-8">
        <h2 id="list-title" className="font-display-tight text-2xl font-semibold">
          My list{" "}
          <span lang="ur" dir="rtl" className="urdu-text text-xl font-normal text-muted">
            میری فہرست
          </span>
        </h2>
        <p className="mt-1 text-sm text-muted">Tick a fast when you have kept it. You can change the reason too.</p>

        {groups.length === 0 && (
          <p className="neu-inset mt-5 p-5 text-sm text-muted">The list is empty. Missed fasts you add appear here.</p>
        )}

        <div className="mt-5 grid gap-6">
          {groups.map((g) => (
            <div key={g.year}>
              <h3 className="flex flex-wrap items-baseline justify-between gap-2 font-semibold">
                {yearLabel(g.year)}
                <span className="text-sm font-normal text-muted">
                  {g.done} of {g.entries.length} made up
                </span>
              </h3>
              <ul className="mt-2 grid gap-2">
                {g.entries.map((e) => {
                  const r = reasonOf(e.reason);
                  // Fasts without a known day are counted among themselves: Fast 1, Fast 2...
                  const name = e.day ? `Day ${e.day}` : `Fast ${g.entries.filter((x) => !x.day).indexOf(e) + 1}`;
                  return (
                    // Name and remove on the first line, the reason below
                    <li
                      key={e.id}
                      className="neu-inset grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 p-2.5"
                    >
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={e.madeUp}
                        onClick={() => toggleMadeUp(e.id)}
                        className="order-1 flex min-h-11 min-w-0 items-center gap-3 rounded-[var(--radius-control)] px-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        <span
                          className={cn(
                            "grid size-8 shrink-0 place-items-center rounded-full border-2",
                            e.madeUp ? "border-transparent text-white" : "border-current text-muted",
                          )}
                          style={e.madeUp ? { background: TEAL } : undefined}
                        >
                          {e.madeUp && <CheckIcon size={16} weight="bold" aria-hidden />}
                        </span>
                        <span className="min-w-0">
                          <span className={cn("block font-semibold", e.madeUp && "line-through decoration-2")}>
                            {name}
                          </span>
                          <span className="block text-xs text-muted">{e.madeUp ? "Made up" : "Still to make up"}</span>
                        </span>
                      </button>
                      <span className="order-3 col-span-2 flex items-center gap-1.5 pl-12">
                        <span className="size-2.5 shrink-0 rounded-full" style={{ background: r.color }} aria-hidden />
                        <select
                          aria-label={`Reason for ${name}`}
                          value={e.reason}
                          onChange={(ev) => setReason(e.id, ev.target.value as ReasonId)}
                          className="min-h-11 max-w-44 rounded-[var(--radius-control)] bg-transparent px-1 text-sm"
                        >
                          {REASONS.map((x) => (
                            <option key={x.id} value={x.id}>
                              {x.en}
                            </option>
                          ))}
                        </select>
                      </span>
                      {confirm === e.id ? (
                        <span className="order-2 flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              removeEntry(e.id);
                              setConfirm(null);
                            }}
                            className="min-h-11 rounded-[var(--radius-control)] px-3 text-sm font-semibold text-danger"
                          >
                            Remove
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirm(null)}
                            className="neu-raised-sm neu-press min-h-11 rounded-[var(--radius-control)] px-3 text-sm font-semibold"
                          >
                            Keep
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirm(e.id)}
                          aria-label={`Remove ${name} of ${yearLabel(g.year)}`}
                          className="order-2 grid size-11 place-items-center rounded-full text-muted hover:text-danger"
                        >
                          <TrashIcon size={18} aria-hidden />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
