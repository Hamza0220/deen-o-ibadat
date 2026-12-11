"use client";

import { useSyncExternalStore, type CSSProperties } from "react";
import {
  BookOpenTextIcon,
  CheckIcon,
  ForkKnifeIcon,
  GiftIcon,
  HandCoinsIcon,
  HandsPrayingIcon,
  HeartIcon,
  LockSimpleIcon,
  MedalIcon,
  MosqueIcon,
  MoonStarsIcon,
  StarIcon,
} from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import { ProfileAvatar } from "@/components/profiles/ProfileAvatar";
import { Siraj } from "@/components/kids/Siraj";
import { cn } from "@/lib/cn";
import {
  DEEDS,
  eidDay,
  localIso,
  markEidOpened,
  ramadanDays,
  readNekiyan,
  readNekiyanFor,
  serverNekiyan,
  shiftIso,
  subscribeNekiyan,
  tally,
  toggleDeed,
  type DeedId,
} from "@/lib/kids/nekiyan";
import { readProfiles, serverProfiles, subscribeProfiles } from "@/lib/profiles";
import { EXPECTED_FIRST_NIGHT, firstNight, subscribeTaraweehStart } from "@/lib/ramadan";

/**
 * The good deeds chart of Noor World. Each day the child (or a grown-up with them) taps the stickers they earned.
 * The week strip and the 30-day Ramadan board fill with colour, and on Eid the child opens their Eid card. Every
 * sticker is a step; a missed day takes nothing away. Kept on this device, per child profile; nothing is sent.
 */

const ICONS: Record<DeedId, Icon> = {
  taraweeh: MoonStarsIcon,
  salah: MosqueIcon,
  surah: BookOpenTextIcon,
  learnt: MedalIcon,
  iftar: ForkKnifeIcon,
  sadqa: HandCoinsIcon,
  dua: HandsPrayingIcon,
  kind: HeartIcon,
};

const noop = () => () => {};
const dayName = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });
const longDate = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const asDate = (iso: string) => new Date(`${iso}T00:00:00Z`);
const deedColor = (id: DeedId) => DEEDS.find((d) => d.id === id)?.color;

export function GoodDeeds() {
  const state = useSyncExternalStore(subscribeNekiyan, readNekiyan, serverNekiyan);
  const profiles = useSyncExternalStore(subscribeProfiles, readProfiles, serverProfiles);
  const start = useSyncExternalStore(subscribeTaraweehStart, firstNight, () => EXPECTED_FIRST_NIGHT);
  const today = useSyncExternalStore(noop, () => localIso(), () => null);
  if (today === null) return <div className="kw-card h-64" aria-label="Loading" />;

  const todays = state.days[today] ?? [];
  const { total, byDeed } = tally(state);
  const week = Array.from({ length: 7 }, (_, i) => shiftIso(today, i - 6));
  const ramadan = ramadanDays(start);
  const eid = eidDay(start);
  const eidOpen = today >= eid;
  const kids = profiles?.profiles.filter((p) => p.kind === "kid") ?? [];
  const active = kids.find((p) => p.id === profiles?.activeId) ?? null;
  const daysToRamadan = Math.round((asDate(ramadan[0]).getTime() - asDate(today).getTime()) / 86_400_000);
  // The Eid card counts only the stickers of the 30 days of Ramadan
  const inRamadan = tally({ ...state, days: Object.fromEntries(ramadan.map((d) => [d, state.days[d] ?? []])) });
  const favourite = DEEDS.reduce((best, d) => (inRamadan.byDeed[d.id] > inRamadan.byDeed[best.id] ? d : best), DEEDS[0]);

  return (
    <div className="grid gap-6">
      {/* The child and their stickers */}
      <section className="kw-card p-5 text-center sm:p-7" aria-label="My stickers">
        <Siraj className="kw-float mx-auto w-12" gradientId="nekiyan-siraj" />
        {active && (
          <p className="mt-2 flex items-center justify-center gap-2 text-sm font-bold">
            <ProfileAvatar avatar={active.avatar} size="sm" /> {active.name}&apos;s good deeds
          </p>
        )}
        <div className="mt-3 grid grid-cols-2 gap-3 text-sm font-bold">
          <div className="rounded-2xl bg-[#fff0c9] px-3 py-3">
            <span className="block text-4xl font-extrabold tabular-nums">{todays.length}</span>
            today ·{" "}
            <span lang="ur" className="urdu-text font-normal">
              آج
            </span>
          </div>
          <div className="rounded-2xl bg-[#e6f6f1] px-3 py-3">
            <span className="block text-4xl font-extrabold tabular-nums">{total}</span>
            in all ·{" "}
            <span lang="ur" className="urdu-text font-normal">
              کل
            </span>
          </div>
        </div>
        <p className="mt-3 text-sm font-semibold opacity-80">{longDate.format(asDate(today))}</p>
      </section>

      {/* Today's stickers */}
      <section aria-labelledby="today-title">
        <h2 id="today-title" className="mb-3 text-center text-xl font-extrabold text-[#fff8e6]">
          What good did I do today?
          <span lang="ur" className="urdu-text block font-normal text-[#f5c451]">
            آج میں نے کیا نیکی کی؟
          </span>
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {DEEDS.map((d) => {
            const on = todays.includes(d.id);
            const DeedIcon = ICONS[d.id];
            return (
              <li key={d.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleDeed(today, d.id)}
                  className={cn(
                    "clay clay-press relative flex h-full min-h-40 w-full flex-col items-center gap-2 px-3 py-4 text-center",
                    "focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#f5c451]",
                  )}
                  style={{ "--clay": on ? d.color : "#fff8e6" } as CSSProperties}
                >
                  {on && (
                    <span className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-[#0b1026] text-[#ffd86b]">
                      <CheckIcon size={16} weight="bold" aria-hidden />
                    </span>
                  )}
                  <span className="grid size-14 place-items-center rounded-full bg-white/70">
                    <DeedIcon size={30} weight={on ? "fill" : "duotone"} aria-hidden />
                  </span>
                  <span className="text-sm font-extrabold leading-tight">{d.en}</span>
                  <span lang="ur" className="urdu-text text-sm leading-[1.9]">
                    {d.ur}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-center text-sm text-white/75">Tap again to take a sticker off.</p>
      </section>

      {/* This week */}
      <section aria-labelledby="week-title" className="kw-card p-5">
        <h2 id="week-title" className="text-center text-lg font-extrabold">
          My week{" "}
          <span lang="ur" className="urdu-text font-normal">
            میرا ہفتہ
          </span>
        </h2>
        <ol className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-3">
          {week.map((day) => {
            const list = state.days[day] ?? [];
            return (
              <li
                key={day}
                aria-label={`${longDate.format(asDate(day))}: ${list.length} stickers`}
                className={cn(
                  "flex min-h-28 flex-col items-center gap-1 rounded-2xl bg-[#fff0c9] px-1 py-2",
                  day === today && "ring-4 ring-[#f5c451]",
                )}
              >
                <span className="text-xs font-bold">{dayName.format(asDate(day))}</span>
                <span className="flex flex-wrap justify-center gap-1">
                  {list.map((id) => (
                    <span key={id} className="size-3 rounded-full sm:size-4" style={{ background: deedColor(id) }} />
                  ))}
                </span>
                <span className="mt-auto text-sm font-extrabold tabular-nums">{list.length || ""}</span>
              </li>
            );
          })}
        </ol>
      </section>

      {/* The 30 days of Ramadan */}
      <section
        aria-labelledby="board-title"
        className="rounded-[2rem] border-2 border-[#f5c451]/40 bg-[linear-gradient(170deg,#0b1026,#1b1d52_60%,#3d2f72)] p-5 text-[#fff8e6]"
      >
        <h2 id="board-title" className="text-center text-lg font-extrabold">
          My Ramadan board{" "}
          <span lang="ur" className="urdu-text font-normal text-[#f5c451]">
            میرا رمضان
          </span>
        </h2>
        {daysToRamadan > 0 && (
          <p className="mt-2 text-center text-sm text-white/85">
            Ramadan begins in {daysToRamadan} {daysToRamadan === 1 ? "day" : "days"}. Every sticker before then still
            counts!
          </p>
        )}
        <ol className="mt-4 grid grid-cols-6 gap-2 sm:grid-cols-10">
          {ramadan.map((day, i) => {
            const n = state.days[day]?.length ?? 0;
            return (
              <li
                key={day}
                aria-label={`Day ${i + 1}: ${n} stickers`}
                className={cn(
                  "grid aspect-square place-items-center rounded-xl text-sm font-extrabold",
                  n > 0 ? "bg-[#ffd86b] text-[#0b1026]" : "bg-white/10 text-white/70",
                  day === today && "ring-4 ring-[#f5c451]",
                )}
              >
                {n > 0 ? (
                  <span className="grid place-items-center leading-none">
                    <StarIcon size={14} weight="fill" aria-hidden />
                    {n}
                  </span>
                ) : (
                  i + 1
                )}
              </li>
            );
          })}
        </ol>
      </section>

      {/* How many of each */}
      {total > 0 && (
        <section aria-labelledby="tally-title" className="kw-card p-5">
          <h2 id="tally-title" className="text-center text-lg font-extrabold">
            My sticker book{" "}
            <span lang="ur" className="urdu-text font-normal">
              میری کتاب
            </span>
          </h2>
          <ul className="mt-3 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:grid-cols-4">
            {DEEDS.map((d) => {
              const DeedIcon = ICONS[d.id];
              return (
                <li
                  key={d.id}
                  className="flex items-center gap-2 rounded-2xl px-3 py-2"
                  style={{ background: `${d.color}66` }}
                >
                  <DeedIcon size={22} weight="fill" aria-hidden />
                  <span className="min-w-0 flex-1 text-xs font-bold">{d.en.replace(/^I /, "")}</span>
                  <span className="text-lg font-extrabold tabular-nums">{byDeed[d.id]}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* The Eid card */}
      <section aria-labelledby="eid-title" className="kw-card p-6 text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-[#ffd86b]">
          {eidOpen ? (
            <GiftIcon size={34} weight="fill" aria-hidden />
          ) : (
            <LockSimpleIcon size={30} weight="fill" aria-hidden />
          )}
        </span>
        <h2 id="eid-title" className="mt-3 text-2xl font-extrabold">
          My Eid card
          <span lang="ur" className="urdu-text block text-xl font-normal">
            میرا عید کارڈ
          </span>
        </h2>
        {!eidOpen && (
          <p className="mt-2 text-sm font-semibold opacity-80">
            It opens on Eid, from {longDate.format(asDate(eid))} (when the moon is seen). Keep collecting stickers!
          </p>
        )}
        {eidOpen && !state.eidOpened && (
          <button
            type="button"
            onClick={markEidOpened}
            className="clay clay-press mt-4 min-h-14 w-full px-6 text-lg font-extrabold [--clay:#ffd86b]"
          >
            Open my Eid card
          </button>
        )}
        {eidOpen && state.eidOpened && (
          <div className="mt-4 rounded-3xl bg-[linear-gradient(160deg,#fff4dc,#ffe3a6)] p-5">
            <p className="text-3xl font-extrabold">Eid Mubarak!</p>
            <p lang="ur" className="urdu-text text-3xl leading-[2]">
              عید مبارک
            </p>
            <p className="mt-2 font-bold">
              {inRamadan.total > 0
                ? `This Ramadan you collected ${inRamadan.total} ${inRamadan.total === 1 ? "sticker" : "stickers"}.`
                : "May Allah accept your fasts and good deeds."}
            </p>
            {inRamadan.total > 0 && (
              <p className="text-sm font-semibold opacity-80">
                The good deed you did most: {favourite.en.replace(/^I /, "").toLowerCase()}.
              </p>
            )}
          </div>
        )}
      </section>

      {/* The family */}
      {kids.length > 1 && (
        <section aria-labelledby="family-title" className="kw-card p-5">
          <h2 id="family-title" className="text-center text-lg font-extrabold">
            Everyone&apos;s stickers{" "}
            <span lang="ur" className="urdu-text font-normal">
              سب کی نیکیاں
            </span>
          </h2>
          <ul className="mt-3 grid gap-2">
            {kids.map((kid) => {
              const mine = tally(readNekiyanFor(kid.id)).total;
              return (
                <li key={kid.id} className="flex items-center gap-3 rounded-2xl bg-[#fff0c9] px-3 py-2">
                  <ProfileAvatar avatar={kid.avatar} size="md" />
                  <span className="min-w-0 flex-1 truncate font-extrabold">{kid.name}</span>
                  <span className="text-sm font-bold">
                    {mine} {mine === 1 ? "sticker" : "stickers"}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-center text-xs opacity-75">
            Choose a child on the Noor World map to fill in their chart.
          </p>
        </section>
      )}
    </div>
  );
}
