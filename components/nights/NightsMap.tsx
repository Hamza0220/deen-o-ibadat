"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { MoonStarsIcon, StarFourIcon } from "@phosphor-icons/react";
import { useHijriOffset } from "@/components/calendar/HijriOffsetControl";
import { cn } from "@/lib/cn";
import { nextOccurrence, todayUtc, addDays } from "@/lib/hijri";
import { ASHRAS, ODD_NIGHTS, ashraOf, nightEvening } from "@/lib/ramadan-guide";
import { EXPECTED_FIRST_NIGHT, firstNight, nightOn, subscribeTaraweehStart } from "@/lib/ramadan";

/**
 * The 30 nights of Ramadan in the three colours of its tens, with the odd nights of the last ten marked, the date
 * of each night, and the night of the middle of Sha'ban. Dates follow the first night the reader set on Tonight
 * (or the expected one), and the moon-sighting shift they chose on the calendar. Nothing is sent anywhere.
 */

const day = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const short = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const urduDay = new Intl.DateTimeFormat("ur-PK", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

const noopSubscribe = () => () => {};

function useFirstNight(): string {
  return useSyncExternalStore(subscribeTaraweehStart, firstNight, () => EXPECTED_FIRST_NIGHT);
}

export function NightsMap() {
  const startIso = useFirstNight();
  const offset = useHijriOffset();
  const start = new Date(`${startIso}T00:00:00Z`);
  // Today's date is read only in the browser, so it is never frozen into the prerendered page.
  const today = useSyncExternalStore(noopSubscribe, () => nightOn(startIso), () => null);
  const todayIso = useSyncExternalStore(noopSubscribe, () => todayUtc().toISOString().slice(0, 10), () => null);
  const [picked, setPicked] = useState<number | null>(null);
  const selected = picked ?? today ?? 27;
  const ashra = ashraOf(selected);
  const odd = (ODD_NIGHTS as readonly number[]).includes(selected);
  const evening = nightEvening(start, selected);

  // 15 Sha'ban: its night begins the evening before that day.
  const shaban = todayIso
    ? nextOccurrence({ month: 8, day: 15, en: "", ur: "" }, new Date(`${todayIso}T00:00:00Z`), offset)
    : null;
  const shabanEvening = shaban ? addDays(shaban.date, -1) : null;

  return (
    <div className="grid gap-6">
      {/* The chosen night */}
      <div
        className="relative overflow-hidden rounded-[var(--radius-card)] p-5 text-center sm:p-7"
        style={{ background: `linear-gradient(160deg, ${ashra.color.soft}, #ffffff 120%)`, color: ashra.color.ink }}
      >
        <div
          aria-hidden
          className="name-glow pointer-events-none absolute -top-24 left-1/2 size-72 -translate-x-1/2 rounded-full"
          style={{ background: `radial-gradient(closest-side, ${ashra.color.glow}, transparent)` }}
        />
        <p className="relative text-xs font-semibold uppercase tracking-[0.25em]">
          Night {selected} · {ashra.en}
        </p>
        <p lang="ur" className="urdu-text relative mt-1 text-lg">
          {ashra.ur}
        </p>
        <p className="font-display-tight relative mt-3 text-3xl font-semibold sm:text-4xl">
          Begins at sunset, {day.format(evening)}
        </p>
        <p lang="ur" className="urdu-text relative mt-1 text-xl">
          غروبِ آفتاب سے شروع: {urduDay.format(evening)}
        </p>
        {odd && (
          <p className="relative mx-auto mt-4 inline-flex items-center gap-2 rounded-full bg-white/70 px-4 py-2 text-sm font-semibold">
            <StarFourIcon size={18} weight="fill" aria-hidden />
            An odd night of the last ten: look for Laylat al-Qadr
            <span lang="ur" className="urdu-text font-normal">
              طاق رات
            </span>
          </p>
        )}
        <p className="relative mt-4 text-xs opacity-80">
          Dates follow your first night ({short.format(start)}).{" "}
          <Link href="/tonight" className="font-semibold underline underline-offset-2">
            Change it
          </Link>{" "}
          if your moon sighting differs.
        </p>
      </div>

      {/* The three tens */}
      <div className="grid gap-4 md:grid-cols-3">
        {ASHRAS.map((a) => (
          <section
            key={a.id}
            aria-label={a.en}
            className="rounded-[var(--radius-card)] p-4 sm:p-5"
            style={{ background: a.color.soft, color: a.color.ink }}
          >
            <h3 className="font-display-tight text-lg font-semibold leading-tight">{a.en}</h3>
            <p lang="ur" className="urdu-text text-base">
              {a.ur}
            </p>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {Array.from({ length: a.to - a.from + 1 }, (_, k) => a.from + k).map((n) => {
                const isOdd = (ODD_NIGHTS as readonly number[]).includes(n);
                const on = n === selected;
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPicked(n)}
                    aria-pressed={on}
                    aria-label={`Night ${n}${isOdd ? ", an odd night of the last ten" : ""}${n === today ? ", tonight" : ""}`}
                    className={cn(
                      "relative grid aspect-square min-h-11 place-items-center rounded-xl text-sm font-semibold tabular-nums transition active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2",
                      on ? "text-white shadow-lg" : "bg-white/70",
                    )}
                    style={on ? { background: a.color.solid, outlineColor: a.color.solid } : { outlineColor: a.color.solid }}
                  >
                    {n}
                    {isOdd && (
                      <StarFourIcon
                        size={12}
                        weight="fill"
                        aria-hidden
                        className="absolute right-1 top-1"
                        style={{ color: on ? "#fff3c4" : a.color.solid }}
                      />
                    )}
                    {n === today && <span aria-hidden className="absolute -bottom-1 size-2 rounded-full bg-current" />}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Sha'ban's middle night */}
      {shaban && shabanEvening && (
      <div className="flex flex-wrap items-center gap-4 rounded-[var(--radius-card)] bg-[#1b1d52] p-5 text-[#fff8e6]">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white/10 text-[#f5c451]" aria-hidden>
          <MoonStarsIcon size={26} weight="fill" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#f5c451]">
            Night of the middle of Sha&apos;ban · Shab-e-Barat
          </p>
          <p className="font-display-tight text-xl font-semibold sm:text-2xl">
            Begins at sunset, {day.format(shabanEvening)}
          </p>
          <p lang="ur" className="urdu-text text-lg text-white/85">
            شبِ برات: {urduDay.format(shabanEvening)}
          </p>
        </div>
        <p className="text-sm text-white/75">
          {shaban.daysLeft === 0 ? "Tomorrow evening is its night" : `${shaban.daysLeft} days to the 15th of Sha'ban`}
        </p>
      </div>
      )}
    </div>
  );
}
