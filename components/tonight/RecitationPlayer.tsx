"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  PauseIcon,
  PlayIcon,
  SkipBackIcon,
  SkipForwardIcon,
  SpeakerHighIcon,
} from "@phosphor-icons/react";
import { ReciterPicker, reciterLabel, useChosenRecitation } from "@/components/quran/reciter";
import type { Reciter } from "@/lib/quran/recitation";
import type { AudioTrack } from "@/lib/quran/tonight";
import { cn } from "@/lib/cn";
import { announcePlay, onOtherPlay } from "./audio";

const PLAYER_ID = "juz-player";
const SPEEDS = [1, 1.25] as const;

/** Tonight's juz in the reciter the reader chose (the default reciter's audio comes from the server). */
export function RecitationPlayer({
  tracks,
  juz,
  reciters,
  defaultReciter,
  surahNames,
}: {
  tracks: AudioTrack[];
  juz: number;
  reciters: Reciter[];
  defaultReciter: { id: number; name: string };
  /** Surah number to name, for the "now playing" label */
  surahNames: Record<number, string>;
}) {
  const chosen = useChosenRecitation({ defaultId: defaultReciter.id, defaultItems: tracks, query: `juz=${juz}`, field: "tracks" });
  const reciter = reciters.find((r) => r.id === chosen.id);
  const name = reciter ? reciterLabel(reciter) : defaultReciter.name;
  const picker = <ReciterPicker reciters={reciters} value={chosen.id} className="mt-4 max-w-md" />;

  if (!chosen.items) {
    return (
      <div aria-busy={chosen.loading}>
        <p className="text-sm text-muted" role="status">
          {chosen.failed ? `${name}'s recitation could not be loaded. Please choose another reciter.` : `Loading ${name}…`}
        </p>
        {picker}
      </div>
    );
  }
  // Keyed by reciter so a new voice starts from the first ayah.
  return <JuzPlayer key={chosen.id} tracks={chosen.items} reciter={name} surahNames={surahNames} picker={picker} />;
}

/**
 * Plays tonight's juz ayah by ayah (one human recitation file per ayah, from
 * Quran Foundation). Never text-to-speech. Shows which ayah is playing.
 */
function JuzPlayer({
  tracks,
  reciter,
  surahNames,
  picker,
}: {
  tracks: AudioTrack[];
  reciter: string;
  surahNames: Record<number, string>;
  picker: ReactNode;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [failed, setFailed] = useState(false);
  const wantPlay = useRef(false);

  const track = tracks[index];
  const [surah, ayah] = (track?.key ?? "0:0").split(":").map(Number);

  // Pause when another recitation starts on the page.
  useEffect(() => onOtherPlay(PLAYER_ID, () => audio.current?.pause()), []);

  // Load the next file when the ayah changes; keep playing if we were playing.
  useEffect(() => {
    const el = audio.current;
    if (!el || !track) return;
    el.src = track.url;
    el.playbackRate = speed;
    if (wantPlay.current) {
      el.play().catch(() => setPlaying(false));
    }
    // speed is applied separately below; only the track changes the source.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track]);

  useEffect(() => {
    if (audio.current) audio.current.playbackRate = speed;
  }, [speed]);

  if (tracks.length === 0) {
    return (
      <div>
        <p className="text-sm text-muted">Audio is not available right now. You can read the ayat below.</p>
        {picker}
      </div>
    );
  }

  function toggle() {
    const el = audio.current;
    if (!el) return;
    if (el.paused) {
      wantPlay.current = true;
      setFailed(false);
      announcePlay(PLAYER_ID);
      el.play().catch(() => {
        wantPlay.current = false;
        setFailed(true);
      });
    } else {
      wantPlay.current = false;
      el.pause();
    }
  }

  function go(step: number) {
    setIndex((i) => Math.min(tracks.length - 1, Math.max(0, i + step)));
  }

  return (
    <div>
      <audio
        ref={audio}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => {
          setFailed(true);
          setPlaying(false);
        }}
        onEnded={() => {
          if (index < tracks.length - 1) setIndex(index + 1);
          else wantPlay.current = false;
        }}
      />

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Pause recitation" : "Play recitation"}
          className="metal-gold grid h-16 w-16 shrink-0 cursor-pointer place-items-center rounded-full"
        >
          {playing ? <PauseIcon size={26} weight="fill" aria-hidden /> : <PlayIcon size={26} weight="fill" aria-hidden />}
        </button>
        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="font-semibold">
            {surahNames[surah] ?? `Surah ${surah}`} · Ayah {ayah}
          </p>
          <p className="text-sm text-muted">
            {index + 1} of {tracks.length} ayat · {reciter}
          </p>
        </div>
      </div>

      {/* Progress through tonight's ayat */}
      <div className="neu-inset mt-5 h-2 overflow-hidden rounded-full" aria-hidden>
        <div
          className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-300"
          style={{ width: `${((index + 1) / tracks.length) * 100}%` }}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => go(-1)}
            disabled={index === 0}
            className="neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-1.5 px-3.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            <SkipBackIcon size={16} weight="fill" aria-hidden />
            Previous ayah
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            disabled={index === tracks.length - 1}
            className="neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-1.5 px-3.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next ayah
            <SkipForwardIcon size={16} weight="fill" aria-hidden />
          </button>
        </div>
        <div role="radiogroup" aria-label="Playback speed" className="neu-inset flex gap-1 p-1">
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={speed === s}
              onClick={() => setSpeed(s)}
              className={cn(
                "min-h-10 cursor-pointer rounded-[0.6rem] px-3 text-sm font-semibold",
                speed === s ? "neu-raised-sm text-accent" : "text-muted hover:text-text",
              )}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>

      {failed && (
        <p role="alert" className="mt-3 flex items-center gap-2 text-sm text-muted">
          <SpeakerHighIcon size={16} aria-hidden />
          Audio is not available right now. You can read the ayat below.
        </p>
      )}
      {picker}
    </div>
  );
}
