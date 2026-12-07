"use client";

import { useState, useSyncExternalStore } from "react";
import { CaretLeftIcon, CaretRightIcon, MoonStarsIcon } from "@phosphor-icons/react";
import { HijriOffsetControl, useHijriOffset } from "./HijriOffsetControl";
import {
  HIJRI_EVENTS,
  HIJRI_MONTHS,
  eventsOn,
  hijriOf,
  monthDays,
  nextOccurrence,
  shiftMonth,
  todayUtc,
  type HijriMonth,
} from "@/lib/hijri";
import { cn } from "@/lib/cn";

const noop = () => () => {};
/** Today as YYYY-MM-DD: a string, so the snapshot stays equal between renders. */
const todayIso = () => todayUtc().toISOString().slice(0, 10);
const isoOf = (day: Date) => day.toISOString().slice(0, 10);

const fullDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
const shortDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});
const dayMonth = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short" });
const monthYear = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "short", year: "numeric" });

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const urduDigits = (n: number) => String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
const monthName = (month: number) => HIJRI_MONTHS[month - 1] ?? ["", ""];

function daysLabel(daysLeft: number): string {
  if (daysLeft === 0) return "Today";
  if (daysLeft === 1) return "Tomorrow";
  return `In ${daysLeft} days`;
}

/**
 * Islamic calendar: today's Hijri date, how far away both Eids are, a month
 * view with the Gregorian date under each day, and the reader's moon-sighting
 * shift. Everything is calculated on the device; nothing is sent anywhere.
 */
export function IslamicCalendar() {
  const iso = useSyncExternalStore(noop, todayIso, () => null);
  const offset = useHijriOffset();
  const [view, setView] = useState<HijriMonth | null>(null);

  if (!iso) {
    return (
      <div className="grid gap-6" aria-label="Loading the calendar">
        <div className="night-sky h-72 rounded-[var(--radius-card)] motion-safe:animate-pulse" />
        <div className="neu-raised h-[28rem] motion-safe:animate-pulse" />
      </div>
    );
  }

  const today = new Date(`${iso}T00:00:00Z`);
  const now = hijriOf(today, offset);
  const [nowEn, nowUr] = monthName(now.month);
  const shown = view ?? { year: now.year, month: now.month };
  const [shownEn, shownUr] = monthName(shown.month);
  const isCurrentMonth = shown.year === now.year && shown.month === now.month;
  const days = monthDays(shown, offset);
  const blanks = days[0].getUTCDay();

  const upcoming = HIJRI_EVENTS.map((event) => ({ event, ...nextOccurrence(event, today, offset) })).sort(
    (a, b) => a.daysLeft - b.daysLeft,
  );
  const eids = upcoming.filter((u) => u.event.eid).sort((a, b) => a.event.month - b.event.month);
  const monthEvents = days.flatMap((day, i) =>
    eventsOn({ ...shown, day: i + 1 }).map((event) => ({ event, day, hijriDay: i + 1 })),
  );

  return (
    <div className="grid gap-6">
      {/* Today and the two Eids */}
      <section aria-labelledby="today-title" className="night-sky relative overflow-hidden rounded-[var(--radius-card)] p-6 sm:p-8">
        <div className="relative grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div>
            <h2 id="today-title" className="text-xs font-semibold uppercase tracking-[0.2em] text-[#e2b04a]">
              Today
            </h2>
            <p className="mt-4 flex items-end gap-4">
              <span className="font-display-tight text-7xl font-semibold leading-none text-[#e2b04a] sm:text-8xl">
                {now.day}
              </span>
              <span className="pb-1">
                <span className="font-display-tight block text-3xl font-semibold leading-tight sm:text-4xl">{nowEn}</span>
                <span className="block text-[#ede9e1]/75">{now.year} AH</span>
              </span>
            </p>
            <p lang="ur" dir="rtl" className="urdu-text mt-3 inline-block text-2xl">
              {urduDigits(now.day)} {nowUr} {urduDigits(now.year)} ہجری
            </p>
            <p className="mt-2 text-[#ede9e1]/80">{fullDate.format(today)}</p>
          </div>

          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1" aria-label="The two Eids">
            {eids.map(({ event, date, hijriYear, daysLeft }) => (
              <li key={event.en} className="glass-night flex items-center gap-4 p-5">
                <span
                  className="metal-gold inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
                  aria-hidden
                >
                  <MoonStarsIcon size={24} weight="duotone" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#e2b04a]">{daysLabel(daysLeft)}</p>
                  <h3 className="font-display-tight text-2xl font-semibold leading-tight">
                    {event.en}{" "}
                    <span lang="ur" dir="rtl" className="urdu-text text-lg font-normal">
                      {event.ur}
                    </span>
                  </h3>
                  <p className="text-sm text-[#ede9e1]/80">
                    {shortDate.format(date)} · {event.day} {monthName(event.month)[0]} {hijriYear}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-start">
        {/* Month view */}
        <section aria-labelledby="month-title" className="neu-raised p-4 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setView(shiftMonth(shown, -1))}
              aria-label="Previous month"
              className="neu-raised-sm neu-press inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center"
            >
              <CaretLeftIcon size={18} weight="bold" aria-hidden />
            </button>
            <div className="min-w-0 text-center">
              <h2 id="month-title" aria-live="polite" className="font-display-tight text-2xl font-semibold sm:text-3xl">
                {shownEn} {shown.year}
              </h2>
              <p className="text-sm text-muted">
                <span lang="ur" dir="rtl" className="urdu-text">
                  {shownUr}
                </span>{" "}
                · {monthYear.format(days[0])}
                {monthYear.format(days[0]) !== monthYear.format(days[days.length - 1]) &&
                  ` – ${monthYear.format(days[days.length - 1])}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setView(shiftMonth(shown, 1))}
              aria-label="Next month"
              className="neu-raised-sm neu-press inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center"
            >
              <CaretRightIcon size={18} weight="bold" aria-hidden />
            </button>
          </div>

          <div className="mt-3 flex min-h-11 justify-center">
            {!isCurrentMonth && (
              <button
                type="button"
                onClick={() => setView(null)}
                className="inline-flex min-h-11 cursor-pointer items-center px-3 text-sm font-semibold text-accent underline-offset-4 hover:underline"
              >
                Back to this month
              </button>
            )}
          </div>

          <div aria-hidden className="mt-2 grid grid-cols-7 gap-1.5 text-center text-xs font-semibold sm:gap-2">
            {WEEKDAYS.map((name) => (
              <span key={name} className={name === "Fri" ? "text-accent" : "text-muted"}>
                {name}
              </span>
            ))}
          </div>
          <ol className="mt-2 grid grid-cols-7 gap-1.5 sm:gap-2" aria-label={`${shownEn} ${shown.year}`}>
            {Array.from({ length: blanks }, (_, i) => (
              <li key={`blank-${i}`} aria-hidden />
            ))}
            {days.map((day, i) => {
              const hijriDay = i + 1;
              const events = eventsOn({ ...shown, day: hijriDay });
              const isToday = isoOf(day) === iso;
              const isEid = events.some((e) => e.eid);
              return (
                <li
                  key={isoOf(day)}
                  aria-current={isToday ? "date" : undefined}
                  className={cn(
                    "relative flex min-h-14 min-w-0 flex-col items-center justify-center rounded-[var(--radius-control)] px-0.5 py-1.5 text-center sm:min-h-20",
                    isToday ? "metal-gold" : events.length > 0 ? "neu-inset" : "",
                  )}
                >
                  <span className="font-display-tight text-lg font-semibold leading-none sm:text-2xl" aria-hidden>
                    {hijriDay}
                  </span>
                  <span className={cn("mt-1 text-[0.7rem] leading-none", isToday ? "text-[#3b2a0a]" : "text-muted")} aria-hidden>
                    {dayMonth.format(day)}
                  </span>
                  {events.length > 0 && (
                    <>
                      <span
                        className={cn(
                          "mt-1 hidden max-w-full truncate px-1 text-[0.7rem] font-semibold leading-tight sm:block",
                          isToday ? "text-[#3b2a0a]" : "text-accent",
                        )}
                        aria-hidden
                      >
                        {events[0].en}
                      </span>
                      <span
                        className={cn(
                          "absolute right-1.5 top-1.5 rounded-full sm:hidden",
                          isEid ? "h-2 w-2 bg-accent" : "h-1.5 w-1.5 bg-accent/70",
                        )}
                        aria-hidden
                      />
                    </>
                  )}
                  <span className="sr-only">
                    {hijriDay} {shownEn}, {fullDate.format(day)}
                    {isToday && ", today"}
                    {events.map((e) => `, ${e.en}`).join("")}
                  </span>
                </li>
              );
            })}
          </ol>

          {monthEvents.length > 0 && (
            <ul className="mt-6 space-y-2" aria-label={`Special days in ${shownEn}`}>
              {monthEvents.map(({ event, day, hijriDay }) => (
                <li key={event.en} className="neu-inset flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3">
                  <span className="font-semibold">
                    {event.en}{" "}
                    <span lang="ur" dir="rtl" className="urdu-text font-normal text-muted">
                      {event.ur}
                    </span>
                  </span>
                  <span className="text-sm text-muted">
                    {hijriDay} {shownEn} · {shortDate.format(day)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="grid gap-6">
          {/* Coming up */}
          <section aria-labelledby="upcoming-title" className="neu-raised p-6">
            <h2 id="upcoming-title" className="font-display-tight text-2xl font-semibold">
              Coming up
            </h2>
            <ol className="mt-4 space-y-3">
              {upcoming.map(({ event, date, hijriYear, daysLeft }) => (
                <li key={event.en} className="flex items-start justify-between gap-4 border-b border-line pb-3 last:border-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {event.en}{" "}
                      <span lang="ur" dir="rtl" className="urdu-text font-normal text-muted">
                        {event.ur}
                      </span>
                    </p>
                    <p className="text-sm text-muted">
                      {shortDate.format(date)} · {event.day} {monthName(event.month)[0]} {hijriYear}
                    </p>
                  </div>
                  <span className={cn("shrink-0 text-sm font-semibold", event.eid ? "text-accent" : "text-muted")}>
                    {daysLabel(daysLeft)}
                  </span>
                </li>
              ))}
            </ol>
          </section>

          {/* Moon sighting */}
          <section aria-labelledby="sighting-title" className="neu-raised p-6">
            <h2 id="sighting-title" className="font-display-tight text-2xl font-semibold">
              Moon sighting
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              These dates are calculated (Umm al-Qura calendar). In Pakistan the Ruet-e-Hilal Committee announces each
              new month, and Eid, after the moon is sighted, so your local date can differ by a day. Match it here.
            </p>
            <p lang="ur" dir="rtl" className="urdu-text mt-2 text-muted">
              یہ تاریخیں حساب سے ہیں۔ پاکستان میں رویتِ ہلال کمیٹی چاند دیکھ کر اعلان کرتی ہے، اس لیے ایک دن کا فرق ہو سکتا
              ہے۔
            </p>
            <HijriOffsetControl className="mt-4" />
          </section>
        </div>
      </div>
    </div>
  );
}
