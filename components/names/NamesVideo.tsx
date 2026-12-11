"use client";

import { useState } from "react";
import { PlayIcon } from "@phosphor-icons/react";

/**
 * eAlim's "Asma-ul-Husna (99 Names of Allah)", all 99 names recited, played in YouTube's own player (embedding is
 * allowed for this video; the audio is never copied into the App). Nothing from YouTube loads until the reader
 * presses play, and then only from youtube-nocookie.com (allowed in next.config.ts on grown-up pages only).
 */

const VIDEO_ID = "ta_tTZrarE0";
const WATCH_URL = `https://www.youtube.com/watch?v=${VIDEO_ID}`;
const EMBED_URL = `https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&rel=0`;

export function NamesVideo() {
  const [open, setOpen] = useState(false);

  return (
    <section aria-labelledby="names-video" className="neu-raised p-4 sm:p-6">
      <h2 id="names-video" className="font-display-tight text-2xl font-semibold">
        All 99 names, recited{" "}
        <span lang="ur" className="urdu-text text-xl font-normal text-muted">
          ننانوے نام، آواز کے ساتھ
        </span>
      </h2>
      <p className="mt-1 text-sm leading-6 text-muted">
        The full Asma-ul-Husna in one recording, from eAlim, played in YouTube&apos;s player.
      </p>

      <div className="mt-4 aspect-video overflow-hidden rounded-2xl bg-[#0b1026]">
        {open ? (
          <iframe
            src={EMBED_URL}
            title="Asma-ul-Husna (99 Names of Allah), eAlim"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="size-full border-0"
          />
        ) : (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="grid size-full place-items-center bg-[linear-gradient(170deg,#0b1026_0%,#1b1d52_45%,#3d2f72_100%)] text-[#fff8e6] focus-visible:outline-2 focus-visible:outline-[#f5c451]"
          >
            <span className="flex flex-col items-center gap-3">
              <span lang="ar" dir="rtl" translate="no" className="quran-text name-gold text-5xl leading-[1.6] sm:text-6xl">
                الأسماء الحسنى
              </span>
              <span className="flex min-h-12 items-center gap-2 rounded-full bg-[#f5c451] px-6 font-semibold text-[#1c1917]">
                <PlayIcon size={20} weight="fill" aria-hidden />
                Play the 99 names
              </span>
            </span>
          </button>
        )}
      </div>

      <p className="mt-3 text-xs leading-5 text-muted">
        Recording by eAlim (
        <a href={WATCH_URL} target="_blank" rel="noopener noreferrer" className="underline">
          watch on YouTube
        </a>
        ). The video loads from YouTube only when you press play.
      </p>
    </section>
  );
}
