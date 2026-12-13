"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useSyncExternalStore } from "react";
import {
  BookOpenTextIcon,
  ClockIcon,
  CompassIcon,
  HandsPrayingIcon,
  HandTapIcon,
  MoonStarsIcon,
} from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import { useNow, usePrayerSettings } from "@/components/prayer/hooks";
import { readAsaanCount, subscribeAsaan } from "@/lib/asaan";
import { PRAYERS, formatCountdown, formatTime, prayerDay, qiblaBearing, type PrayerKey } from "@/lib/prayer";
import { AsaanCard, AsaanLoading, FOCUS } from "./ui";

/**
 * The live parts of Asaan mode: the home page's five big buttons, the prayer times page and the sehri and iftar
 * page. Times come from the same prayer settings as the full app (city, method, Asr), kept on this device.
 */

const nameOf = (key: PrayerKey) => PRAYERS.find((p) => p.key === key) ?? PRAYERS[0];

/** "in 2 hours 5 minutes" is easier to read aloud than "2h 05m". */
function inWords(ms: number): string {
  const total = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return m <= 1 ? "in a minute" : `in ${m} minutes`;
  return `in ${h} hour${h === 1 ? "" : "s"}${m ? ` ${m} minute${m === 1 ? "" : "s"}` : ""}`;
}

function inUrdu(ms: number): string {
  const total = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${Math.max(m, 1)} منٹ میں`;
  return `${h} گھنٹے${m ? ` ${m} منٹ` : ""} میں`;
}

/* --------------------------------- Home --------------------------------- */

function Tile({
  href,
  icon: TileIcon,
  color,
  en,
  ur,
  children,
}: {
  href: string;
  icon: Icon;
  color: string;
  en: string;
  ur: string;
  children?: ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        className={`flex min-h-28 items-center gap-4 rounded-3xl border-2 border-[#d9cdb3] bg-white p-4 hover:border-[#0f5132] sm:gap-5 sm:p-5 ${FOCUS}`}
      >
        <span
          className="grid size-16 shrink-0 place-items-center rounded-2xl text-white sm:size-20"
          style={{ background: color }}
          aria-hidden
        >
          <TileIcon size={40} weight="fill" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-2xl font-bold leading-tight sm:text-3xl">{en}</span>
          <span lang="ur" dir="rtl" className="urdu-text block text-2xl leading-[1.9] text-[#0f5132]">
            {ur}
          </span>
          {children && <span className="block text-xl font-semibold text-[#3d4f45]">{children}</span>}
        </span>
      </Link>
    </li>
  );
}

const noop = () => () => {};

export function AsaanHome() {
  const settings = usePrayerSettings();
  const now = useNow();
  const count = useSyncExternalStore(subscribeAsaan, readAsaanCount, () => 0);
  const today = useSyncExternalStore(
    noop,
    () => new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(new Date()),
    () => null,
  );
  const day = settings && now ? prayerDay(settings, now) : null;
  const next = day ? nameOf(day.next.key) : null;

  return (
    <>
      <div className="mt-8 mb-6">
        <h1 className="text-4xl font-bold sm:text-5xl">Assalamu alaikum</h1>
        <p lang="ur" dir="rtl" className="urdu-text text-4xl leading-[1.9] text-[#0f5132]">
          السلام علیکم
        </p>
        {today && <p className="mt-1 text-2xl font-semibold text-[#3d4f45]">{today}</p>}
      </div>

      <ul className="grid gap-4" aria-label="Asaan mode">
        <Tile href="/asaan/namaz" icon={ClockIcon} color="#0f5132" en="Prayer times" ur="نماز کے اوقات">
          {day && next && settings
            ? `Next: ${next.en} at ${formatTime(day.next.at, settings.place)}`
            : "Today's five prayers"}
        </Tile>
        <Tile href="/asaan/roza" icon={MoonStarsIcon} color="#7a4fd1" en="Sehri and iftar" ur="سحری اور افطار">
          {day && settings
            ? `${day.fast.kind === "iftar" ? "Iftar" : "Sehri ends"} at ${formatTime(day.fast.at, settings.place)}`
            : "Today's times"}
        </Tile>
        <Tile href="/asaan/qibla" icon={CompassIcon} color="#165b4c" en="Qibla direction" ur="قبلہ کا رخ">
          {settings
            ? `${Math.round(qiblaBearing(settings.place))}° from North · ${settings.place.name}`
            : "Find the direction of Makkah"}
        </Tile>
        <Tile href="/asaan/quran" icon={BookOpenTextIcon} color="#8a5a12" en="Listen to the Quran" ur="قرآن سنیں">
          Large text, one ayah at a time
        </Tile>
        <Tile href="/asaan/tasbeeh" icon={HandTapIcon} color="#1f6f8b" en="Tasbeeh" ur="تسبیح">
          {count > 0 ? `Count: ${count}` : "Tap to count"}
        </Tile>
        <Tile href="/asaan/duain" icon={HandsPrayingIcon} color="#9c3d2e" en="Duas" ur="دعائیں">
          Sehri, iftar and Laylat al-Qadr
        </Tile>
      </ul>
    </>
  );
}

/* ----------------------------- Prayer times ----------------------------- */

export function AsaanPrayer() {
  const settings = usePrayerSettings();
  const now = useNow();
  if (!settings || !now) return <AsaanLoading />;
  const day = prayerDay(settings, now);
  const five: PrayerKey[] = ["fajr", "dhuhr", "asr", "maghrib", "isha"];

  return (
    <div className="grid gap-5">
      <AsaanCard solid="#0f5132" className="text-center">
        <p className="text-2xl font-semibold">Next prayer</p>
        <p className="mt-1 text-5xl font-bold sm:text-6xl">{nameOf(day.next.key).en}</p>
        <p lang="ur" className="urdu-text text-4xl leading-[1.9]">
          {nameOf(day.next.key).ur}
        </p>
        <p className="mt-2 text-4xl font-bold tabular-nums">{formatTime(day.next.at, settings.place)}</p>
        <p className="mt-1 text-2xl">{inWords(day.next.at.getTime() - now.getTime())}</p>
        <p lang="ur" dir="rtl" className="urdu-text text-2xl leading-[1.9]">
          {inUrdu(day.next.at.getTime() - now.getTime())}
        </p>
      </AsaanCard>

      <ul className="grid gap-3" aria-label="Today's prayers">
        {five.map((key) => {
          const isNow = day.current === key;
          const p = nameOf(key);
          return (
            <li
              key={key}
              className={`flex min-h-20 items-center justify-between gap-4 rounded-3xl border-2 px-5 py-3 ${
                isNow ? "border-[#0f5132] bg-[#e3f1e8]" : "border-[#d9cdb3] bg-white"
              }`}
            >
              <span>
                <span className="block text-3xl font-bold">{p.en}</span>
                <span lang="ur" className="urdu-text block text-2xl leading-[1.8] text-[#0f5132]">
                  {p.ur}
                </span>
              </span>
              <span className="text-right">
                <span className="block text-3xl font-bold tabular-nums">{formatTime(day.today[key], settings.place)}</span>
                {isNow && <span className="block text-xl font-bold text-[#0f5132]">Now · ابھی</span>}
              </span>
            </li>
          );
        })}
      </ul>

      <p className="text-xl text-[#3d4f45]">
        Times for <b className="text-[#13261d]">{settings.place.name}</b>. To change the city, open{" "}
        <Link href="/prayer" className={`font-bold text-[#0f5132] underline underline-offset-4 ${FOCUS}`}>
          Prayer settings
        </Link>{" "}
        in the full app.
      </p>
    </div>
  );
}

/* ---------------------------- Sehri and iftar ---------------------------- */

export function AsaanFast() {
  const settings = usePrayerSettings();
  const now = useNow();
  if (!settings || !now) return <AsaanLoading />;
  const day = prayerDay(settings, now);
  const iftar = day.fast.kind === "iftar";
  const left = day.fast.at.getTime() - now.getTime();

  return (
    <div className="grid gap-5">
      <AsaanCard solid="#2a2350" className="text-center">
        <p className="text-2xl font-semibold">{iftar ? "Iftar" : "Sehri ends"}</p>
        <p lang="ur" className="urdu-text text-3xl leading-[1.9]">
          {iftar ? "افطار" : "سحری ختم"}
        </p>
        <p className="mt-2 text-6xl font-bold tabular-nums">{formatTime(day.fast.at, settings.place)}</p>
        <p className="mt-2 text-3xl font-bold tabular-nums" aria-live="off">
          {formatCountdown(left)}
        </p>
        <p className="text-2xl">{inWords(left)}</p>
        <p lang="ur" dir="rtl" className="urdu-text text-2xl leading-[1.9]">
          {inUrdu(left)}
        </p>
      </AsaanCard>

      <ul className="grid gap-3" aria-label="Today">
        {[
          { en: "Sehri ends (Fajr)", ur: "سحری کا آخری وقت", at: day.today.fajr },
          { en: "Iftar (Maghrib)", ur: "افطار کا وقت", at: day.today.maghrib },
        ].map((row) => (
          <li
            key={row.en}
            className="flex min-h-20 items-center justify-between gap-4 rounded-3xl border-2 border-[#d9cdb3] bg-white px-5 py-3"
          >
            <span>
              <span className="block text-2xl font-bold">{row.en}</span>
              <span lang="ur" className="urdu-text block text-2xl leading-[1.8] text-[#0f5132]">
                {row.ur}
              </span>
            </span>
            <span className="text-3xl font-bold tabular-nums">{formatTime(row.at, settings.place)}</span>
          </li>
        ))}
      </ul>

      <Link
        href="/asaan/duain"
        className={`flex min-h-20 items-center justify-center rounded-3xl border-2 border-[#0f5132] bg-white px-5 text-2xl font-bold text-[#0f5132] ${FOCUS}`}
      >
        Duas for sehri and iftar ·{" "}
        <span lang="ur" className="urdu-text ms-2 font-normal">
          دعائیں
        </span>
      </Link>

      <p className="text-xl text-[#3d4f45]">
        Times for <b className="text-[#13261d]">{settings.place.name}</b>. Please follow your local mosque if it
        announces a different time.
      </p>
    </div>
  );
}
