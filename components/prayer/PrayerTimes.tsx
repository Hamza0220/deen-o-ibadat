"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRightIcon, CrosshairIcon, MapPinIcon, MoonIcon, SunHorizonIcon } from "@phosphor-icons/react";
import {
  CITIES,
  formatCountdown,
  formatTime,
  METHODS,
  PRAYERS,
  prayerDay,
  savePrayerSettings,
  type MethodKey,
  type PrayerKey,
  type PrayerSettings,
} from "@/lib/prayer";
import { cn } from "@/lib/cn";
import { requestLocation, useLiveLocation, useNow, usePrayerSettings, type LocateState } from "./hooks";

const LABEL = Object.fromEntries(PRAYERS.map((p) => [p.key, p])) as Record<
  PrayerKey,
  (typeof PRAYERS)[number]
>;

function Bilingual({ ur, en, className }: { ur: string; en: string; className?: string }) {
  return (
    <>
      <span data-tr-lang="ur" lang="ur" className={cn("urdu-text", className)}>
        {ur}
      </span>
      <span data-tr-lang="en" className={className}>
        {en}
      </span>
    </>
  );
}

/** Placeholder with the same height, shown before the browser knows the time and place. */
function Skeleton({ compact }: { compact: boolean }) {
  return <div className={cn("neu-inset motion-safe:animate-pulse", compact ? "h-40" : "h-96")} aria-hidden />;
}

/**
 * Where the times are for, and whether they follow the reader's live location.
 * Shared by the prayer page, the Home card and the Qibla page.
 */
export function LocationStatus({ settings, state }: { settings: PrayerSettings; state: LocateState }) {
  const { place, auto } = settings;
  let note: string;
  if (!auto) note = "Chosen city";
  else if (state === "locating") note = "Finding your location…";
  else if (state === "denied") note = `Location is off, so this is for ${place.name}. Allow location for this site, or choose your city.`;
  else if (state === "unavailable") note = "Your location could not be found right now. Showing the last known place.";
  else if (place.gps) note = "Live location: times follow you wherever you are";
  else note = "Waiting for your location…";

  const showButton = !auto || state === "denied" || state === "unavailable" || state === "live";
  return (
    <div className="flex flex-wrap items-center justify-between gap-2" aria-live="polite">
      <p className="flex min-w-0 items-start gap-2 text-sm">
        <MapPinIcon
          size={18}
          weight={auto && place.gps && state !== "denied" ? "fill" : "regular"}
          className={cn("mt-0.5 shrink-0", auto && place.gps ? "text-accent" : "text-muted")}
          aria-hidden
        />
        <span className="min-w-0">
          <span className="font-semibold">{place.name}</span>
          <span className="block text-xs text-muted">{note}</span>
        </span>
      </p>
      {showButton && (
        <button
          type="button"
          onClick={() => requestLocation(true)}
          className="neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-semibold"
        >
          <CrosshairIcon size={14} aria-hidden />
          {auto && state === "live" ? "Update" : "Use my location"}
        </button>
      )}
    </div>
  );
}

/**
 * Today's prayer times, the next prayer with a countdown, and Sehri / Iftar.
 * `compact` is the Home card; the full version also has the settings.
 */
export function PrayerTimes({ compact = false }: { compact?: boolean }) {
  const settings = usePrayerSettings();
  const now = useNow();
  // Follows the reader's location: found when the page opens and again when they come back.
  const locate = useLiveLocation(settings?.auto);
  if (!settings || !now) return <Skeleton compact={compact} />;

  const day = prayerDay(settings, now);
  const { place } = settings;
  const next = LABEL[day.next.key];
  const fastIsSehri = day.fast.kind === "sehri";

  const summary = (
    <div className={cn("grid gap-4", !compact && "sm:grid-cols-2")}>
      <div className={cn(!compact && "sm:col-span-2")}>
        <LocationStatus settings={settings} state={locate} />
      </div>
      <div className="neu-inset p-5" aria-live="off">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
          <Bilingual ur="اگلی نماز" en="Next prayer" className="normal-case tracking-normal" />
        </p>
        <p className="mt-2 flex items-baseline justify-between gap-3">
          <span className="font-display-tight text-3xl font-semibold">
            <Bilingual ur={next.ur} en={next.en} />
          </span>
          <span className="text-lg font-semibold text-accent">{formatTime(day.next.at, place)}</span>
        </p>
        <p className="mt-1 text-sm text-muted">in {formatCountdown(day.next.at.getTime() - now.getTime())}</p>
      </div>

      <div className="neu-inset p-5">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted">
          {fastIsSehri ? <MoonIcon size={14} aria-hidden /> : <SunHorizonIcon size={14} aria-hidden />}
          {fastIsSehri ? (
            <Bilingual ur="سحری کا اختتام" en="Sehri ends" className="normal-case tracking-normal" />
          ) : (
            <Bilingual ur="افطار" en="Iftar" className="normal-case tracking-normal" />
          )}
        </p>
        <p className="mt-2 flex items-baseline justify-between gap-3">
          <span className="font-display-tight text-3xl font-semibold">{formatTime(day.fast.at, place)}</span>
          <span className="text-sm text-muted">in {formatCountdown(day.fast.at.getTime() - now.getTime())}</span>
        </p>
        <p className="mt-1 text-sm text-muted">
          Sehri ends {formatTime(fastIsSehri ? day.fast.at : day.tomorrow.fajr, place)} · Iftar{" "}
          {formatTime(now >= day.today.maghrib ? day.tomorrow.maghrib : day.today.maghrib, place)}
        </p>
      </div>
    </div>
  );

  if (compact) {
    return (
      <div>
        {summary}
        <Link
          href="/prayer"
          className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-accent underline-offset-4 hover:underline"
        >
          All prayer times <ArrowRightIcon size={14} aria-hidden />
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="grid content-start gap-6 lg:col-span-2">
        {summary}
        <section aria-labelledby="today-times" className="neu-raised p-6">
          <h2 id="today-times" className="font-semibold">
            Today in {place.name}
          </h2>
          <ul className="mt-4 grid gap-2">
            {PRAYERS.map((p) => {
              const isCurrent = day.current === p.key;
              const isNext = day.next.key === p.key && day.next.at === day.today[p.key];
              return (
                <li
                  key={p.key}
                  className={cn(
                    "flex min-h-14 items-center justify-between gap-3 rounded-xl px-4",
                    isCurrent ? "neu-raised-sm" : "neu-inset",
                    p.key === "sunrise" && "opacity-80",
                  )}
                  aria-current={isCurrent ? "time" : undefined}
                >
                  <span className="flex items-center gap-3">
                    <span className={cn("font-semibold", isCurrent && "text-accent")}>
                      <Bilingual ur={p.ur} en={p.en} />
                    </span>
                    {isCurrent && <span className="text-xs font-semibold text-accent">Now</span>}
                    {isNext && <span className="text-xs text-muted">Next</span>}
                  </span>
                  <span className={cn("tabular-nums font-semibold", isCurrent && "text-accent")}>
                    {formatTime(day.today[p.key], place)}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-xs leading-5 text-muted">
            Times are calculated on your device for {place.gps ? "your location" : "the city centre"} with{" "}
            {METHODS[settings.method]} and{" "}
            {settings.asr === "hanafi" ? "Hanafi" : "Shafi'i"} Asr (adhan-js). If your local mosque&apos;s timetable
            differs, follow your mosque.
          </p>
        </section>
      </div>
      <PrayerSettingsPanel settings={settings} />
    </div>
  );
}

function PrayerSettingsPanel({ settings }: { settings: PrayerSettings }) {
  const [status, setStatus] = useState<string | null>(null);
  // Live location (or an old custom place) is not one of the listed cities.
  const isCustom = settings.auto || !CITIES.some((c) => c.name === settings.place.name && c.lat === settings.place.lat);

  function update(next: Partial<PrayerSettings>) {
    if (!savePrayerSettings({ ...settings, ...next })) setStatus("This browser could not save your choice.");
  }

  const field = "mt-1.5 min-h-12 w-full rounded-xl border border-field bg-surface px-3.5 text-base";

  return (
    <section aria-labelledby="prayer-settings" className="neu-raised content-start p-6">
      <h2 id="prayer-settings" className="font-semibold">
        Your place and method
      </h2>

      <label className="mt-4 block text-sm font-semibold" htmlFor="prayer-city">
        City
      </label>
      <select
        id="prayer-city"
        className={field}
        value={isCustom ? "" : settings.place.name}
        onChange={(e) => {
          const city = CITIES.find((c) => c.name === e.target.value);
          // Picking a city turns live location off; "Use my location" turns it back on.
          if (city) update({ place: city, auto: false });
        }}
      >
        {isCustom && <option value="">{settings.auto ? "My live location" : settings.place.name}</option>}
        {CITIES.map((c) => (
          <option key={c.name} value={c.name}>
            {c.name}
          </option>
        ))}
      </select>

      <button
        type="button"
        onClick={() => requestLocation(true)}
        className="neu-raised-sm neu-press mt-3 inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold"
      >
        <CrosshairIcon size={16} aria-hidden />
        {settings.auto ? "Update my location" : "Use my live location"}
      </button>

      <label className="mt-5 block text-sm font-semibold" htmlFor="prayer-method">
        Calculation method
      </label>
      <select
        id="prayer-method"
        className={field}
        value={settings.method}
        onChange={(e) => update({ method: e.target.value as MethodKey })}
      >
        {(Object.keys(METHODS) as MethodKey[]).map((key) => (
          <option key={key} value={key}>
            {METHODS[key]}
          </option>
        ))}
      </select>

      <p className="mt-5 text-sm font-semibold" id="asr-label">
        Asr time
      </p>
      <div role="radiogroup" aria-labelledby="asr-label" className="neu-inset mt-1.5 grid grid-cols-2 gap-1 p-1">
        {(
          [
            ["hanafi", "Hanafi"],
            ["shafi", "Shafi'i, Maliki, Hanbali"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={settings.asr === value}
            onClick={() => update({ asr: value })}
            className={cn(
              "min-h-11 cursor-pointer rounded-[0.65rem] px-2 text-xs font-semibold transition-colors duration-200",
              settings.asr === value ? "neu-raised-sm text-accent" : "text-muted hover:text-text",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {status && (
        <p role="status" className="mt-4 text-sm text-muted">
          {status}
        </p>
      )}
      <p className="mt-4 text-xs text-muted">Saved on this device only. Nothing is sent to our server.</p>
    </section>
  );
}
