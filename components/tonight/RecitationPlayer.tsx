"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import {
  PauseIcon,
  PlayIcon,
  RepeatIcon,
  SkipBackIcon,
  SkipForwardIcon,
  SpeakerHighIcon,
} from "@phosphor-icons/react";
import { ReciterPicker, reciterLabel, useChosenRecitation } from "@/components/quran/reciter";
import type { Reciter } from "@/lib/quran/recitation";
import type { AudioTrack } from "@/lib/quran/tonight";
import { cn } from "@/lib/cn";
import { useRecitation, type RepeatMode } from "@/components/quran/useRecitation";

const PLAYER_ID = "juz-player";
const SPEEDS = [1, 1.25] as const;
const REPEAT_OPTIONS: { id: RepeatMode; label: string; title: string }[] = [
  { id: "off", label: "1×", title: "Play once" },
  { id: "3", label: "3×", title: "Repeat each ayah 3 times" },
  { id: "5", label: "5×", title: "Repeat each ayah 5 times" },
  { id: "ayah", label: "∞ Ayah", title: "Loop current ayah" },
];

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

/* ------------------------------ Play mode (saved on the device) ------------------------------ */

type Mode = "juz" | "ayah";
const MODE_KEY = "dio:v1:play-mode";
const MODE_EVENT = "dio-play-mode-change";

function readMode(): Mode {
  try {
    return window.localStorage.getItem(MODE_KEY) === "ayah" ? "ayah" : "juz";
  } catch {
    return "juz";
  }
}
function subscribeMode(onChange: () => void) {
  window.addEventListener(MODE_EVENT, onChange);
  return () => window.removeEventListener(MODE_EVENT, onChange);
}
function saveMode(mode: Mode) {
  try {
    window.localStorage.setItem(MODE_KEY, mode);
  } catch {
    // Storage blocked: the choice lasts while the page is open.
  }
  window.dispatchEvent(new Event(MODE_EVENT));
}

const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: "juz", label: "Whole juz", hint: "Plays on without stopping" },
  { id: "ayah", label: "One ayah", hint: "Stops after each ayah" },
];

/**
 * Plays tonight's juz (a human recitation from Quran Foundation; never text-to-speech).
 * - "Whole juz": the surah's own continuous recording plays straight through, ayah after ayah, to the end of the juz.
 * - "One ayah": stops at the end of each ayah; Play goes on with the next one.
 * The phone's lock screen shows the ayah and has play, pause, next and previous.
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
  const mode = useSyncExternalStore(subscribeMode, readMode, () => "juz" as Mode);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);

  const label = (i: number) => {
    const [s, a] = (tracks[i]?.key ?? "0:0").split(":").map(Number);
    return `${surahNames[s] ?? `Surah ${s}`} · Ayah ${a}`;
  };
  const player = useRecitation(tracks, {
    id: PLAYER_ID,
    label,
    artist: reciter,
    album: "Deen o Ibadat · Tonight",
    stopEachAyah: () => readMode() === "ayah",
  });
  const { index, playing, waiting, failed, repeat, repeatStep, toggle, go } = player;

  const track = tracks[index];
  const [surah, ayah] = (track?.key ?? "0:0").split(":").map(Number);
  const repeatCounter = repeat === "3" || repeat === "5" ? ` · repeat ${repeatStep}/${repeat}` : "";

  if (tracks.length === 0) {
    return (
      <div>
        <p className="text-sm text-muted">Audio is not available right now. You can read the ayat below.</p>
        {picker}
      </div>
    );
  }

  function changeSpeed(s: (typeof SPEEDS)[number]) {
    setSpeed(s);
    player.changeSpeed(s);
  }

  return (
    <div>
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Pause recitation" : "Play recitation"}
          aria-busy={waiting}
          className="metal-gold relative grid h-16 w-16 shrink-0 cursor-pointer place-items-center rounded-full"
        >
          {playing ? <PauseIcon size={26} weight="fill" aria-hidden /> : <PlayIcon size={26} weight="fill" aria-hidden />}
          {waiting && playing && (
            <span aria-hidden className="absolute inset-1 animate-spin rounded-full border-2 border-transparent border-t-[#1c1917]/40" />
          )}
        </button>
        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="font-semibold">
            {surahNames[surah] ?? `Surah ${surah}`} · Ayah {ayah}
          </p>
          <p className="text-sm text-muted">
            {index + 1} of {tracks.length} ayat · {reciter}{repeatCounter}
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

      {/* How to play: the whole juz without stopping, or one ayah at a time */}
      <div role="radiogroup" aria-label="How to play" className="neu-inset mt-5 grid grid-cols-2 gap-1 p-1">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={mode === m.id}
            onClick={() => saveMode(m.id)}
            className={cn(
              "flex min-h-12 cursor-pointer flex-col items-center justify-center rounded-[0.75rem] px-2 py-1.5 text-center",
              mode === m.id ? "neu-raised-sm text-accent" : "text-muted hover:text-text",
            )}
          >
            <span className="text-sm font-semibold">{m.label}</span>
            <span className="text-[11px] font-medium opacity-80">{m.hint}</span>
          </button>
        ))}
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
        <div className="flex flex-wrap items-center gap-2">
          <div role="radiogroup" aria-label="Repeat ayah" className="neu-inset flex items-center gap-0.5 p-1">
            <RepeatIcon size={14} className="mx-1.5 text-muted" aria-hidden />
            {REPEAT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={repeat === opt.id}
                title={opt.title}
                onClick={() => player.changeRepeat(opt.id)}
                className={cn(
                  "min-h-10 cursor-pointer rounded-[0.6rem] px-2.5 text-xs font-semibold",
                  repeat === opt.id ? "neu-raised-sm text-accent" : "text-muted hover:text-text",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div role="radiogroup" aria-label="Playback speed" className="neu-inset flex gap-1 p-1">
            {SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={speed === s}
                onClick={() => changeSpeed(s)}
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
