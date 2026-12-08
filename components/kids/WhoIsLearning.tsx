"use client";

import Link from "next/link";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import { ProfileAvatar } from "@/components/profiles/ProfileAvatar";
import { readKidsProgressFor } from "@/lib/kids/progress";
import { STAGES } from "@/lib/kids/stages";
import type { Profile } from "@/lib/profiles";
import { Stars } from "./Scenery";

/**
 * When the family has child profiles, Noor World first asks who is learning, so each child keeps their own
 * journey. Grown-ups can look around without a profile.
 */
export function WhoIsLearning({
  kids,
  onPick,
  onGuest,
}: {
  kids: Profile[];
  onPick: (id: string) => void;
  onGuest: () => void;
}) {
  return (
    <div className="relative isolate flex min-h-svh flex-1 flex-col items-center justify-center px-4 py-12">
      <div aria-hidden className="absolute inset-0 -z-20 bg-[linear-gradient(180deg,#0b1026_0%,#1b1d52_55%,#3d2f72_100%)]" />
      <Stars className="pointer-events-none absolute inset-0 -z-10" count={50} />

      <h1 className="kw-rise text-center font-display-tight text-4xl font-semibold text-[#fff8e6] sm:text-5xl">
        Who is learning today?
      </h1>
      <p lang="ur" className="urdu-text kw-rise mt-1 text-center text-2xl leading-[2] text-[#f5c451]">
        آج کون سیکھ رہا ہے؟
      </p>

      <ul className="mt-8 grid w-full max-w-xl grid-cols-2 gap-4 sm:grid-cols-3">
        {kids.map((kid) => {
          const done = readKidsProgressFor(kid.id).done.length;
          return (
            <li key={kid.id}>
              <button
                type="button"
                onClick={() => onPick(kid.id)}
                className="clay clay-press flex w-full flex-col items-center gap-2 px-3 py-5 [--clay:#fff4dc] focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#f5c451]"
              >
                <ProfileAvatar avatar={kid.avatar} size="lg" />
                <span className="max-w-full truncate text-lg font-extrabold">{kid.name}</span>
                <span className="text-xs font-bold text-[#0b1026]/60">
                  {done} of {STAGES.length} stages
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={onGuest}
          className="min-h-12 rounded-full px-5 font-bold text-[#fff8e6] ring-1 ring-white/30 hover:bg-white/10"
        >
          Just looking <span lang="ur" className="urdu-text font-normal">صرف دیکھ رہے ہیں</span>
        </button>
        <Link
          href="/profiles"
          className="inline-flex min-h-12 items-center gap-2 rounded-full px-5 font-bold text-[#fff8e6] ring-1 ring-white/30 hover:bg-white/10"
        >
          <ArrowLeftIcon weight="bold" aria-hidden />
          Grown-ups <span lang="ur" className="urdu-text font-normal">بڑوں کے لیے</span>
        </Link>
      </div>
    </div>
  );
}
