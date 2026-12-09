"use client";

import { useSyncExternalStore } from "react";
import { useHijriOffset } from "@/components/calendar/HijriOffsetControl";
import { HIJRI_MONTHS, hijriOf, todayUtc } from "@/lib/hijri";

/**
 * The phone's home greeting, like a native app's: Salam, today's date and the Islamic date (calculated on the
 * device, with the reader's moon-sighting shift). Server render shows the greeting only, so nothing mismatches.
 */

const noop = () => () => {};
/** Today as YYYY-MM-DD: a string, so the snapshot stays equal between renders */
const todayIso = () => todayUtc().toISOString().slice(0, 10);

const weekday = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });

export function TodayHeader({ className }: { className?: string }) {
  const iso = useSyncExternalStore(noop, todayIso, () => null);
  const offset = useHijriOffset();
  const day = iso ? new Date(`${iso}T00:00:00Z`) : null;
  const hijri = day ? hijriOf(day, offset) : null;
  const [monthEn, monthUr] = hijri ? HIJRI_MONTHS[hijri.month - 1] : ["", ""];

  return (
    <header className={className}>
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[0.8rem] font-semibold text-muted">{day ? weekday.format(day) : " "}</p>
          <h1 className="font-display-tight mt-0.5 text-[1.75rem] font-semibold leading-tight min-[360px]:text-[2rem]">Assalamu alaikum</h1>
        </div>
        <p lang="ur" className="urdu-text shrink-0 pb-1 text-xl text-accent">
          السلام علیکم
        </p>
      </div>
      {hijri && (
        <p className="mt-2 inline-flex items-center gap-2 rounded-full border border-line bg-raised/70 px-3 py-1 text-xs font-semibold text-muted">
          <span>
            {hijri.day} {monthEn} {hijri.year} AH
          </span>
          <span aria-hidden className="h-3 w-px bg-line max-[359px]:hidden" />
          <span lang="ur" className="urdu-text text-sm font-normal leading-none max-[359px]:hidden">
            {hijri.day} {monthUr}
          </span>
        </p>
      )}
    </header>
  );
}
