"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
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

/** What the phone's lock screen and notification show while the juz plays */
function showOnLockScreen(title: string, artist: string) {
  if ("mediaSession" in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({ title, artist, album: "Deen o Ibadat · Tonight" });
  }
}

/** How often, and after how long, an ayah that failed to load is tried again before giving up */
const MAX_RETRIES = 3;
const RETRY_MS = 1500;

const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: "juz", label: "Whole juz", hint: "Plays on without stopping" },
  { id: "ayah", label: "One ayah", hint: "Stops after each ayah" },
];

/**
 * Plays tonight's juz (one human recitation file per ayah, from Quran Foundation; never text-to-speech).
 * - "Whole juz": one ayah flows into the next without a pause, to the end of the juz.
 * - "One ayah": stops after each ayah; Play goes on with the next one.
 * Two audio elements take turns: while one ayah plays, the next is already loading in the other, so there is no
 * gap between ayat. The phone's lock screen shows the ayah and has play, pause, next and previous.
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
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [failed, setFailed] = useState(false);

  // Audio state lives in refs: the element listeners are set up once and must always see the latest values.
  const players = useRef<HTMLAudioElement[] | null>(null);
  const active = useRef(0);
  const at = useRef(0);
  const wantPlay = useRef(false);
  const speedNow = useRef<number>(1);
  /** Retries of the current ayah after a network error (reset once it plays) */
  const retries = useRef(0);

  const track = tracks[index];
  const [surah, ayah] = (track?.key ?? "0:0").split(":").map(Number);

  const label = (i: number) => {
    const [s, a] = (tracks[i]?.key ?? "0:0").split(":").map(Number);
    return `${surahNames[s] ?? `Surah ${s}`} · Ayah ${a}`;
  };

  // Pause when another recitation starts on the page; stop everything when leaving the page.
  useEffect(() => {
    const off = onOtherPlay(PLAYER_ID, () => {
      wantPlay.current = false;
      players.current?.forEach((el) => el.pause());
    });
    return () => {
      off();
      players.current?.forEach((el) => {
        el.pause();
        el.removeAttribute("src");
        el.load();
      });
    };
  }, []);

  if (tracks.length === 0) {
    return (
      <div>
        <p className="text-sm text-muted">Audio is not available right now. You can read the ayat below.</p>
        {picker}
      </div>
    );
  }

  /** Puts ayah `i` into `el` (only if it holds a different one). */
  function load(el: HTMLAudioElement, i: number) {
    if (el.dataset.ayah !== String(i)) {
      el.src = tracks[i].url;
      el.dataset.ayah = String(i);
    }
    el.playbackRate = speedNow.current;
  }

  /** Starts loading ayah `i` in the element that is not playing, so it is ready the moment it is needed. */
  function prepare(i: number) {
    if (!players.current || i >= tracks.length) return;
    load(players.current[1 - active.current], i);
  }

  function setupPlayers(): HTMLAudioElement[] {
    if (players.current) return players.current;
    const make = () => {
      const el = new Audio();
      el.preload = "auto";
      el.addEventListener("playing", () => {
        if (el !== players.current?.[active.current]) return;
        retries.current = 0;
        setPlaying(true);
        setWaiting(false);
      });
      el.addEventListener("waiting", () => el === players.current?.[active.current] && setWaiting(true));
      el.addEventListener("pause", () => {
        // A pause at the end of an ayah is not a stop when the next one follows.
        if (el === players.current?.[active.current] && !wantPlay.current) setPlaying(false);
      });
      el.addEventListener("error", () => {
        if (el !== players.current?.[active.current]) return;
        // A dropped connection should not end the juz: try the same ayah again, from where it stopped.
        if (wantPlay.current && retries.current < MAX_RETRIES) {
          retries.current++;
          const resumeAt = el.currentTime;
          setWaiting(true);
          window.setTimeout(() => {
            if (!wantPlay.current || el !== players.current?.[active.current]) return;
            delete el.dataset.ayah;
            load(el, at.current);
            el.currentTime = resumeAt;
            el.play().catch(() => undefined);
          }, RETRY_MS * retries.current);
          return;
        }
        wantPlay.current = false;
        setFailed(true);
        setPlaying(false);
        setWaiting(false);
      });
      el.addEventListener("ended", () => {
        if (el !== players.current?.[active.current]) return;
        const next = at.current + 1;
        if (next >= tracks.length) {
          wantPlay.current = false;
          setPlaying(false);
          return;
        }
        moveTo(next);
        if (readMode() === "juz" && wantPlay.current) start(next, true);
        else {
          wantPlay.current = false;
          setPlaying(false);
        }
      });
      return el;
    };
    players.current = [make(), make()];

    // Lock screen and headphone buttons
    if ("mediaSession" in navigator) {
      navigator.mediaSession.setActionHandler("play", () => start(at.current, false));
      navigator.mediaSession.setActionHandler("pause", pause);
      navigator.mediaSession.setActionHandler("nexttrack", () => go(1));
      navigator.mediaSession.setActionHandler("previoustrack", () => go(-1));
    }
    return players.current;
  }

  function moveTo(i: number) {
    at.current = i;
    setIndex(i);
  }

  /** Plays ayah `i`; `fromStart` rewinds it (otherwise a paused ayah resumes where it stopped). */
  function start(i: number, fromStart: boolean) {
    const pair = setupPlayers();
    // If the other element already holds this ayah (prepared in advance), switch to it: no loading gap.
    if (pair[active.current].dataset.ayah !== String(i) && pair[1 - active.current].dataset.ayah === String(i)) {
      active.current = 1 - active.current;
    }
    const el = pair[active.current];
    pair[1 - active.current].pause();
    load(el, i);
    if (fromStart || el.ended) el.currentTime = 0;

    wantPlay.current = true;
    setFailed(false);
    setWaiting(true);
    announcePlay(PLAYER_ID);
    showOnLockScreen(label(i), reciter);
    el.play().then(
      () => prepare(i + 1),
      (error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return; // replaced by a newer start
        wantPlay.current = false;
        setFailed(true);
        setPlaying(false);
        setWaiting(false);
      },
    );
  }

  function pause() {
    wantPlay.current = false;
    players.current?.forEach((el) => el.pause());
    setPlaying(false);
    setWaiting(false);
  }

  function toggle() {
    if (wantPlay.current) pause();
    else start(at.current, false);
  }

  function go(step: number) {
    const i = Math.min(tracks.length - 1, Math.max(0, at.current + step));
    if (i === at.current) return;
    moveTo(i);
    if (wantPlay.current) start(i, true);
    else players.current?.forEach((el) => el.pause());
  }

  function changeSpeed(s: (typeof SPEEDS)[number]) {
    speedNow.current = s;
    setSpeed(s);
    players.current?.forEach((el) => (el.playbackRate = s));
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
