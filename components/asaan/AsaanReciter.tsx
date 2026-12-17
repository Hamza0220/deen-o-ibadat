"use client";

import { useRef, useState } from "react";
import { CaretLeftIcon, CaretRightIcon, PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { wasInterrupted } from "@/components/tonight/audio";
import type { SurahAyah } from "@/lib/quran/surah-verses";
import type { Clip } from "@/lib/quran/surah-audio";
import { FOCUS } from "./ui";

/**
 * One ayah at a time, in very large Arabic with its Urdu (and English) translation, and three big buttons:
 * previous, play or pause, next. The Qari's recitation runs on by itself from ayah to ayah. When the surah's
 * single continuous file is available it is used (no pause between ayat); otherwise one file per ayah.
 */

type Track = { key: string; url: string; clip?: Clip };

export function AsaanReciter({ ayat, tracks }: { ayat: SurahAyah[]; tracks: Track[] }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const loadedRef = useRef<string>("");
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  const byKey = new Map(tracks.map((t) => [t.key, t]));
  const ordered = ayat.map((a) => byKey.get(a.key));
  const hasAudio = ordered.every(Boolean);
  const file = ordered[0]?.clip?.file;
  const continuous = hasAudio && !!file && ordered.every((t) => t?.clip?.file === file);

  const ayah = ayat[index];

  function load(src: string) {
    const audio = audioRef.current;
    if (!audio) return null;
    // Also after a failure (a moment without internet): a failed element does not fetch its file again by itself
    if (loadedRef.current !== src || audio.error) {
      audio.src = src;
      loadedRef.current = src;
    }
    return audio;
  }

  function playFrom(i: number) {
    const track = ordered[i];
    if (!track) return;
    const audio = load(continuous ? track.clip!.file : track.url);
    if (!audio) return;
    if (continuous) audio.currentTime = track.clip!.from / 1000;
    setIndex(i);
    setFailed(false);
    audio
      .play()
      .then(() => setPlaying(true))
      .catch((error: unknown) => {
        setPlaying(false);
        if (!wasInterrupted(error)) setFailed(true);
      });
  }

  function toggle() {
    const audio = audioRef.current;
    if (playing && audio) {
      audio.pause();
      setPlaying(false);
    } else {
      playFrom(index);
    }
  }

  function go(i: number) {
    const next = Math.min(Math.max(i, 0), ayat.length - 1);
    if (playing) playFrom(next);
    else setIndex(next);
  }

  /** In the continuous file, follow the Qari: the ayah on screen is the one being recited. */
  function onTime() {
    if (!continuous) return;
    const audio = audioRef.current;
    if (!audio) return;
    const ms = audio.currentTime * 1000;
    const i = ordered.findIndex((t) => t!.clip!.from <= ms && ms < t!.clip!.to);
    if (i >= 0 && i !== index) setIndex(i);
  }

  function onEnded() {
    if (!continuous && index < ayat.length - 1) playFrom(index + 1);
    else setPlaying(false);
  }

  const [, ayahNo] = ayah.key.split(":");

  return (
    <div className="grid gap-5">
      <p className="text-2xl font-bold text-[#3d4f45]">
        Ayah {ayahNo} of {ayat.length}
      </p>

      <figure className="rounded-3xl border-2 border-[#d9cdb3] bg-white p-5 sm:p-8">
        <p lang="ar" dir="rtl" translate="no" className="quran-text text-[2.5rem] text-[#13261d] sm:text-[3rem]">
          {ayah.arabic}
        </p>
        <hr className="my-5 border-[#e8dcc0]" />
        {ayah.urdu && (
          <p lang="ur" dir="rtl" className="urdu-text text-3xl leading-[2] text-[#13261d]">
            {ayah.urdu}
          </p>
        )}
        {ayah.english && <p className="mt-4 text-xl leading-relaxed text-[#3d4f45]">{ayah.english}</p>}
        <figcaption className="mt-4 text-lg font-semibold text-[#8a5a12]">Quran {ayah.key}</figcaption>
      </figure>

      <div className="grid grid-cols-[1fr_1.4fr_1fr] gap-3">
        <button
          type="button"
          onClick={() => go(index - 1)}
          disabled={index === 0}
          className={`grid min-h-24 place-items-center rounded-3xl border-2 border-[#d9cdb3] bg-white text-xl font-bold disabled:opacity-40 ${FOCUS}`}
        >
          <CaretLeftIcon size={36} weight="bold" aria-hidden />
          Back
        </button>
        <button
          type="button"
          onClick={toggle}
          disabled={!hasAudio}
          aria-pressed={playing}
          className={`grid min-h-24 place-items-center rounded-3xl border-2 border-[#0f5132] bg-[#0f5132] text-2xl font-bold text-white disabled:opacity-40 ${FOCUS}`}
        >
          {playing ? <PauseIcon size={44} weight="fill" aria-hidden /> : <PlayIcon size={44} weight="fill" aria-hidden />}
          {playing ? "Pause" : "Listen"}
        </button>
        <button
          type="button"
          onClick={() => go(index + 1)}
          disabled={index === ayat.length - 1}
          className={`grid min-h-24 place-items-center rounded-3xl border-2 border-[#d9cdb3] bg-white text-xl font-bold disabled:opacity-40 ${FOCUS}`}
        >
          <CaretRightIcon size={36} weight="bold" aria-hidden />
          Next
        </button>
      </div>

      {!hasAudio && (
        <p className="text-xl text-[#3d4f45]">The recitation could not be loaded just now. You can still read.</p>
      )}
      {failed && (
        <p role="alert" className="text-xl font-semibold text-[#9c3d2e]">
          The recitation did not start. Please check the internet and tap Listen again.
        </p>
      )}

      <audio
        ref={audioRef}
        preload="none"
        onTimeUpdate={onTime}
        onEnded={onEnded}
        onPause={() => setPlaying(false)}
        onError={() => {
          setPlaying(false);
          setFailed(true);
        }}
      />
    </div>
  );
}
