"use client";

import { useSyncExternalStore } from "react";
import { MoonStarsIcon } from "@phosphor-icons/react";
import { HijriOffsetControl, useHijriOffset } from "@/components/calendar/HijriOffsetControl";
import { hijriOf, nextOccurrence, todayUtc } from "@/lib/hijri";

const noop = () => () => {};
/** Today as YYYY-MM-DD: a string, so the snapshot stays equal between renders. */
const todayIso = () => todayUtc().toISOString().slice(0, 10);

const fullDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const EID_UL_FITR = { month: 10, day: 1, en: "Eid ul Fitr", ur: "عید الفطر" };

/**
 * When Eid ul Fitr is, from the same Hijri calendar as the rest of the app, with the reader's moon-sighting shift.
 * Calculated on the device. In Shawwal after Eid it points to the six fasts.
 */
export function EidCountdown() {
  const iso = useSyncExternalStore(noop, todayIso, () => null);
  const offset = useHijriOffset();

  if (!iso) return <div className="night-sky h-80 rounded-[var(--radius-card)] motion-safe:animate-pulse" aria-label="Loading" />;

  const today = new Date(`${iso}T00:00:00Z`);
  const now = hijriOf(today, offset);
  const next = nextOccurrence(EID_UL_FITR, today, offset);
  const isEid = next.daysLeft === 0;
  const inShawwal = now.month === 10 && now.day > 1;

  return (
    <section
      aria-labelledby="eid-when"
      className="night-sky relative overflow-hidden rounded-[var(--radius-card)] p-6 text-[#f6efe1] sm:p-8"
    >
      <MoonStarsIcon size={120} weight="thin" className="absolute -right-4 -top-4 text-[#e2b04a]/15" aria-hidden />
      <h2 id="eid-when" className="text-xs font-semibold uppercase tracking-[0.2em] text-[#e2b04a]">
        {isEid ? "Today" : `Eid ul Fitr ${next.hijriYear} AH`}
      </h2>

      {isEid ? (
        <>
          <p className="font-display-tight mt-4 text-5xl font-semibold text-[#e2b04a] sm:text-6xl">Eid Mubarak</p>
          <p lang="ur" dir="rtl" className="urdu-text mt-2 text-2xl">
            عید مبارک
          </p>
          <p className="mt-3 text-[#f6efe1]/80">Today is Eid ul Fitr, 1 Shawwal {next.hijriYear} AH.</p>
        </>
      ) : (
        <>
          <p className="mt-4 flex items-end gap-3">
            <span className="font-display-tight text-7xl font-semibold leading-none tabular-nums text-[#e2b04a] sm:text-8xl">
              {next.daysLeft}
            </span>
            <span className="pb-2 text-lg">{next.daysLeft === 1 ? "day to go" : "days to go"}</span>
          </p>
          <p className="mt-3 text-lg font-semibold">{fullDate.format(next.date)}</p>
          <p className="mt-1 text-sm text-[#f6efe1]/75">
            Expected by calculation. The moon sighting where you live decides the day.
          </p>
        </>
      )}

      {inShawwal && (
        <p className="mt-4 text-sm">
          It is Shawwal now.{" "}
          <a href="#e-abudawud-2433" className="font-semibold text-[#e2b04a] underline underline-offset-4">
            The six fasts of Shawwal
          </a>
        </p>
      )}

      <div className="mt-6 rounded-2xl bg-[#f6efe1] p-3 text-[var(--text,#1E2230)]">
        <p className="mb-2 px-1 text-xs font-semibold">Moon seen a day early or late where you live?</p>
        <HijriOffsetControl />
      </div>
    </section>
  );
}
