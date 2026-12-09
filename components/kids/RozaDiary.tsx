"use client";

import { useSyncExternalStore } from "react";
import {
  CrownSimpleIcon,
  FireIcon,
  LampIcon,
  LockSimpleIcon,
  MedalIcon,
  MoonStarsIcon,
  StarIcon,
  SunIcon,
  TrophyIcon,
} from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import { ProfileAvatar } from "@/components/profiles/ProfileAvatar";
import { Siraj } from "@/components/kids/Siraj";
import { cn } from "@/lib/cn";
import {
  REWARDS,
  localIso,
  markRewardSeen,
  markRoza,
  noorStars,
  readRoza,
  readRozaFor,
  rewardsFor,
  serverRoza,
  shiftIso,
  streakOf,
  subscribeRoza,
  unmarkRoza,
  type RewardStatus,
} from "@/lib/kids/roza";
import { readProfiles, serverProfiles, subscribeProfiles } from "@/lib/profiles";

/**
 * The roza diary of Noor World. A grown-up (or the child) taps "I kept my roza today"; every roza lights a star in
 * the sky, builds a streak and unlocks badges. A missed day takes nothing away. Everything is kept on this device,
 * per child profile; nothing is sent anywhere.
 */

const ICONS: Record<RewardStatus["icon"], Icon> = {
  star: StarIcon,
  lamp: LampIcon,
  moon: MoonStarsIcon,
  sun: SunIcon,
  medal: MedalIcon,
  trophy: TrophyIcon,
  flame: FireIcon,
  crown: CrownSimpleIcon,
};

const noop = () => () => {};
const SKY = 30;

function Badge({ reward, big }: { reward: RewardStatus; big?: boolean }) {
  const BadgeIcon = ICONS[reward.icon];
  return (
    <span
      aria-hidden
      className={cn(
        "relative grid shrink-0 place-items-center rounded-full shadow-[inset_0_3px_0_rgba(255,255,255,0.6),inset_0_-4px_0_rgba(0,0,0,0.15),0_8px_16px_-8px_rgba(0,0,0,0.5)]",
        big ? "size-28" : "size-16",
        !reward.unlocked && "grayscale",
      )}
      style={{ background: reward.unlocked ? reward.color : "#cfc8bd", opacity: reward.unlocked ? 1 : 0.7 }}
    >
      {reward.unlocked ? (
        <BadgeIcon size={big ? 56 : 32} weight="fill" color="#2a2350" />
      ) : (
        <LockSimpleIcon size={big ? 44 : 26} weight="fill" color="#5b5568" />
      )}
    </span>
  );
}

export function RozaDiary() {
  const state = useSyncExternalStore(subscribeRoza, readRoza, serverRoza);
  const profiles = useSyncExternalStore(subscribeProfiles, readProfiles, serverProfiles);
  const today = useSyncExternalStore(noop, () => localIso(), () => null);
  if (today === null) return <div className="clay h-64 motion-safe:animate-pulse [--clay:#fff4dc]" aria-label="Loading" />;

  const yesterday = shiftIso(today, -1);
  const count = state.days.length;
  const streak = streakOf(state.days, today);
  const stars = noorStars(state, today);
  const rewards = rewardsFor(state, today);
  const keptToday = state.days.includes(today);
  const keptYesterday = state.days.includes(yesterday);
  const fresh = rewards.find((r) => r.unlocked && !state.seen.includes(r.id));
  const next = rewards.find((r) => !r.unlocked);
  const kids = profiles?.profiles.filter((p) => p.kind === "kid") ?? [];
  const active = profiles?.profiles.find((p) => p.id === profiles.activeId && p.kind === "kid") ?? null;

  return (
    <div className="grid gap-6">
      {/* The child, the count and the big button */}
      <section className="kw-card relative overflow-hidden p-5 text-center sm:p-7" aria-label="My rozas">
        <Siraj className={cn("mx-auto w-14", keptToday && "kw-float")} gradientId="roza-siraj" />
        {active && (
          <p className="mt-2 flex items-center justify-center gap-2 text-sm font-bold">
            <ProfileAvatar avatar={active.avatar} size="sm" /> {active.name}&apos;s roza diary
          </p>
        )}
        <p className="font-display-tight mt-2 text-6xl font-semibold tabular-nums">{count}</p>
        <p className="text-lg font-extrabold">{count === 1 ? "roza kept" : "rozas kept"}</p>
        <p lang="ur" className="urdu-text text-xl leading-[2]">
          {count} روزے رکھے
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3 text-sm font-bold">
          <div className="rounded-2xl bg-[#fff0c9] px-3 py-2">
            <FireIcon size={22} weight="fill" className="mx-auto text-[#e8782c]" aria-hidden />
            <span className="block text-2xl tabular-nums">{streak}</span>
            in a row · <span lang="ur" className="urdu-text font-normal">لگاتار</span>
          </div>
          <div className="rounded-2xl bg-[#e6f6f1] px-3 py-2">
            <StarIcon size={22} weight="fill" className="mx-auto text-[#d9962b]" aria-hidden />
            <span className="block text-2xl tabular-nums">{stars}</span>
            Noor stars · <span lang="ur" className="urdu-text font-normal">نور ستارے</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => (keptToday ? unmarkRoza(today) : markRoza(today))}
          aria-pressed={keptToday}
          className={cn(
            "clay clay-press mt-5 min-h-16 w-full px-6 text-xl font-extrabold",
            keptToday ? "[--clay:#9fe3a8]" : "[--clay:#ffd86b]",
          )}
        >
          {keptToday ? "Roza kept today ✓" : "I kept my roza today"}
          <span lang="ur" className="urdu-text block text-lg font-normal leading-[1.9]">
            {keptToday ? "آج کا روزہ رکھ لیا" : "آج میں نے روزہ رکھا"}
          </span>
        </button>
        {!keptYesterday && (
          <button
            type="button"
            onClick={() => markRoza(yesterday)}
            className="mt-3 min-h-11 rounded-full bg-black/5 px-4 text-sm font-bold"
          >
            I kept it yesterday too <span lang="ur" className="urdu-text font-normal">کل بھی رکھا تھا</span>
          </button>
        )}
        <p className="mt-4 text-sm leading-6 opacity-80">
          A grown-up decides if and how much you fast. Every try is a star, and a day you miss takes nothing away.
        </p>
      </section>

      {/* The sky: one star for each roza */}
      <section aria-label="My sky" className="relative overflow-hidden rounded-[2rem] bg-[linear-gradient(170deg,#0b1026,#1b1d52_60%,#3d2f72)] p-5 text-[#fff8e6]">
        <h2 className="text-center text-lg font-extrabold">
          My sky of rozas <span lang="ur" className="urdu-text font-normal text-[#f5c451]">میرا آسمان</span>
        </h2>
        <ol className="mt-4 grid grid-cols-6 gap-3 sm:grid-cols-10" aria-label={`${Math.min(count, SKY)} of ${SKY} stars lit`}>
          {Array.from({ length: SKY }, (_, i) => {
            const lit = i < count;
            return (
              <li key={i} className="grid place-items-center">
                <StarIcon
                  size={26}
                  weight={lit ? "fill" : "regular"}
                  aria-hidden
                  className={cn(lit ? "kw-twinkle text-[#ffd86b]" : "text-white/25")}
                />
              </li>
            );
          })}
        </ol>
        {next && (
          <p className="mt-4 text-center text-sm font-semibold text-white/85">
            Next: <b>{next.en}</b> · {next.hintEn.toLowerCase()} ({Math.min(next.have, next.need)}/{next.need})
            <span lang="ur" className="urdu-text block text-base">
              {next.ur}: {next.hintUr}
            </span>
          </p>
        )}
        {!next && (
          <p className="mt-4 text-center text-sm font-bold text-[#ffd86b]">You unlocked every badge. Mashallah!</p>
        )}
      </section>

      {/* Badges */}
      <section aria-label="My badges">
        <h2 className="mb-3 text-center text-xl font-extrabold text-[#fff8e6]">
          My badges <span lang="ur" className="urdu-text font-normal text-[#f5c451]">میرے انعامات</span>
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {rewards.map((r) => (
            <li key={r.id} className="kw-card flex flex-col items-center gap-2 p-4 text-center">
              <Badge reward={r} />
              <p className="text-sm font-extrabold leading-tight">{r.en}</p>
              <p lang="ur" className="urdu-text text-base leading-[1.9]">
                {r.ur}
              </p>
              <p className="text-xs opacity-75">{r.unlocked ? "Unlocked!" : r.hintEn}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* The family: each child has their own diary */}
      {kids.length > 0 && (
        <section aria-label="The family" className="kw-card p-5">
          <h2 className="text-center text-lg font-extrabold">
            Everyone&apos;s rozas <span lang="ur" className="urdu-text font-normal">سب کے روزے</span>
          </h2>
          <ul className="mt-3 grid gap-2">
            {kids.map((kid) => {
              const mine = readRozaFor(kid.id);
              const unlocked = rewardsFor(mine, today).filter((r) => r.unlocked).length;
              return (
                <li key={kid.id} className="flex items-center gap-3 rounded-2xl bg-[#fff0c9] px-3 py-2">
                  <ProfileAvatar avatar={kid.avatar} size="md" />
                  <span className="min-w-0 flex-1 truncate font-extrabold">{kid.name}</span>
                  <span className="text-right text-sm font-bold leading-tight">
                    {mine.days.length} {mine.days.length === 1 ? "roza" : "rozas"}
                    <span className="block text-xs font-semibold opacity-75">
                      {streakOf(mine.days, today)} in a row · {unlocked}/{REWARDS.length} badges
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-center text-xs opacity-75">Choose a child on the Noor World map to fill in their diary.</p>
        </section>
      )}

      {/* A new badge: a celebration the child collects once */}
      {fresh && (
        <div role="dialog" aria-modal="true" aria-label="New badge" className="fixed inset-0 z-[80] grid place-items-center bg-[#0b1026]/80 p-4 backdrop-blur-sm">
          <div className="name-in kw-card relative w-full max-w-sm p-7 text-center">
            <p className="text-sm font-extrabold uppercase tracking-[0.2em] text-[#b8791a]">New badge!</p>
            <div className="mt-4 flex justify-center">
              <div className="kw-float">
                <Badge reward={fresh} big />
              </div>
            </div>
            <p className="font-display-tight mt-4 text-3xl font-semibold">{fresh.en}</p>
            <p lang="ur" className="urdu-text text-2xl leading-[2]">
              {fresh.ur}
            </p>
            <p className="text-sm font-semibold opacity-80">+10 Noor stars</p>
            <button
              type="button"
              onClick={() => markRewardSeen([fresh.id])}
              className="clay clay-press mt-5 min-h-14 w-full px-6 text-lg font-extrabold [--clay:#ffd86b]"
            >
              Collect <span lang="ur" className="urdu-text font-normal">لے لیں</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
