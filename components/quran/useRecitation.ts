"use client";

import { useEffect, useRef, useState } from "react";
import { announcePlay, onOtherPlay } from "@/components/tonight/audio";

/**
 * The playback engine shared by the mushaf page and Tonight's juz (a human recitation, never text-to-speech).
 *
 * When every ayah has a `clip` (its place in its surah's single file), the surah file plays straight through, so one
 * ayah runs into the next with no pause, like a recited parah; the ayah shown follows the clock. Only between surahs
 * does a new file start, and it is already loaded in a second audio element by then. Without clips (a reciter with no
 * surah files) each ayah is its own file and the next one is preloaded the same way.
 *
 * A dropped connection retries the same spot a few times before giving up.
 */

export type Playable = { key: string; url: string; clip?: { file: string; from: number; to: number } };
export type RepeatMode = "off" | "3" | "5" | "ayah" | "all";

type Options = {
  /** Only one player sounds at a time across the app */
  id: string;
  /** What the lock screen shows for ayah `i` */
  label: (i: number) => string;
  artist: string;
  album: string;
  /** True to stop at the end of every ayah ("One ayah" mode) */
  stopEachAyah?: () => boolean;
  /** Every frame while playing: the ayah and the time (ms) in the clock its word timings use */
  onTick?: (i: number, ms: number) => void;
  /** After the last ayah */
  onFinish?: () => void;
};

const MAX_RETRIES = 3;
const RETRY_MS = 1500;

function showOnLockScreen(title: string, artist: string, album: string) {
  if ("mediaSession" in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title, artist, album });
}

const allClipped = (items: Playable[]) => items.length > 0 && items.every((i) => i.clip && i.clip.to > i.clip.from);

export function useRecitation(items: Playable[], options: Options) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [failed, setFailed] = useState(false);
  const [finished, setFinished] = useState(false);
  const [repeat, setRepeatState] = useState<RepeatMode>("off");
  const [repeatStep, setRepeatStep] = useState(1);

  // Everything the audio listeners read lives in refs: they are set up once and must see the latest values.
  const list = useRef(items);
  const continuous = useRef(allClipped(items));
  const opts = useRef(options);
  useEffect(() => {
    list.current = items;
    continuous.current = allClipped(items);
    opts.current = options;
  });

  const players = useRef<HTMLAudioElement[] | null>(null);
  const active = useRef(0);
  const at = useRef(0);
  const wantPlay = useRef(false);
  const speed = useRef(1);
  const retries = useRef(0);
  const repeatRef = useRef<RepeatMode>("off");
  const playsRef = useRef(0);
  /** Last known position of the active file (ms), to resume there after a network error */
  const lastMs = useRef(0);

  // Pause when another recitation starts; release the audio when leaving the page.
  useEffect(() => {
    const off = onOtherPlay(options.id, () => {
      wantPlay.current = false;
      players.current?.forEach((el) => el.pause());
    });
    return () => {
      off();
      wantPlay.current = false; // a retry waiting on a dropped connection must not start playing after we leave
      players.current?.forEach((el) => {
        el.pause();
        el.removeAttribute("src");
        el.load();
      });
    };
  }, [options.id]);

  /* ----------------------------- Where each ayah lives ----------------------------- */

  const count = () => list.current.length;
  const src = (i: number) => (continuous.current ? list.current[i].clip!.file : list.current[i].url);
  const from = (i: number) => (continuous.current ? list.current[i].clip!.from : 0);
  const to = (i: number) => (continuous.current ? list.current[i].clip!.to : Infinity);
  /** Where ayah `i` starts when played from its beginning: a surah's first ayah from the top, so its opening is heard */
  const entry = (i: number) => (continuous.current && list.current[i].key.endsWith(":1") ? 0 : from(i));
  function lastInFile(i: number) {
    let j = i;
    while (j + 1 < count() && src(j + 1) === src(i)) j++;
    return j;
  }
  function firstInFile(i: number) {
    let j = i;
    while (j > 0 && src(j - 1) === src(i)) j--;
    return j;
  }

  /* ----------------------------- Audio elements ----------------------------- */

  /** Puts file `s` in `el` (only if it holds a different one). */
  function load(el: HTMLAudioElement, s: string) {
    if (el.dataset.src !== s) {
      el.src = s;
      el.dataset.src = s;
      delete el.dataset.seek;
    }
    el.defaultPlaybackRate = speed.current;
    el.playbackRate = speed.current;
  }

  /** Moves `el` to `ms`, now or as soon as the file's length is known. */
  function seek(el: HTMLAudioElement, ms: number) {
    if (el.readyState >= HTMLMediaElement.HAVE_METADATA) {
      if (Math.abs(el.currentTime * 1000 - ms) > 40) el.currentTime = ms / 1000;
      delete el.dataset.seek;
    } else {
      el.dataset.seek = String(ms);
    }
  }

  const position = (el: HTMLAudioElement) => (el.dataset.seek ? Number(el.dataset.seek) : el.currentTime * 1000);
  const isActive = (el: HTMLAudioElement) => el === players.current?.[active.current];

  /** Loads the next file in the element that is not playing, so it is ready the moment it is needed. */
  function prepare(i: number) {
    const next = lastInFile(i) + 1;
    if (!players.current || next >= count()) return;
    const other = players.current[1 - active.current];
    if (other.dataset.src === src(next)) return;
    load(other, src(next));
    seek(other, entry(next));
  }

  function setup(): HTMLAudioElement[] {
    if (players.current) return players.current;
    const make = () => {
      const el = new Audio();
      el.preload = "auto";
      el.addEventListener("loadedmetadata", () => {
        if (el.dataset.seek) {
          el.currentTime = Number(el.dataset.seek) / 1000;
          delete el.dataset.seek;
        }
      });
      el.addEventListener("playing", () => {
        if (!isActive(el)) return;
        retries.current = 0;
        setPlaying(true);
        setWaiting(false);
      });
      el.addEventListener("waiting", () => isActive(el) && setWaiting(true));
      el.addEventListener("pause", () => {
        if (!isActive(el)) return;
        // Paused by the phone and not by us (a call, the lock screen, headphones pulled out): show Play again. The
        // pause at the end of a file, and the one a new file causes, are not that.
        if (wantPlay.current && el.paused && !el.ended && !el.error) {
          wantPlay.current = false;
          setWaiting(false);
        }
        if (!wantPlay.current) setPlaying(false);
      });
      el.addEventListener("timeupdate", () => isActive(el) && tick()); // keeps going in background tabs
      el.addEventListener("ended", () => isActive(el) && endOfFile());
      el.addEventListener("error", () => {
        if (!isActive(el) || !el.dataset.src) return;
        // A dropped connection should not end the recitation: load the same file again and go on from the same spot.
        if (wantPlay.current && retries.current < MAX_RETRIES) {
          retries.current++;
          setWaiting(true);
          const resume = lastMs.current;
          const file = el.dataset.src;
          window.setTimeout(() => {
            if (!wantPlay.current || !isActive(el)) return;
            delete el.dataset.src;
            load(el, file);
            seek(el, resume);
            el.play().catch(() => undefined);
          }, RETRY_MS * retries.current);
          return;
        }
        stop();
        setFailed(true);
      });
      return el;
    };
    players.current = [make(), make()];
    // setup() runs inside the first tap on Play. iPhones only let an element play later by itself if a tap has
    // touched it, and the second element takes over for the next file, so both are touched here.
    players.current.forEach((el) => el.load());

    // Lock screen and headphone buttons
    if ("mediaSession" in navigator) {
      navigator.mediaSession.setActionHandler("play", () => start(at.current, false));
      navigator.mediaSession.setActionHandler("pause", stop);
      navigator.mediaSession.setActionHandler("nexttrack", () => go(1));
      navigator.mediaSession.setActionHandler("previoustrack", () => go(-1));
    }
    return players.current;
  }

  /* ----------------------------- Playing ----------------------------- */

  const targetPlays = () =>
    repeatRef.current === "3" ? 3 : repeatRef.current === "5" ? 5 : repeatRef.current === "ayah" ? Infinity : 1;

  function resetPlays() {
    playsRef.current = 0;
    setRepeatStep(1);
  }

  function shouldReplayAyah(): boolean {
    const target = targetPlays();
    if (target <= 1) return false;
    const done = playsRef.current + 1;
    if (done < target) {
      playsRef.current = done;
      setRepeatStep(Number.isFinite(target) ? done + 1 : 1);
      return true;
    }
    resetPlays();
    return false;
  }

  function moveTo(i: number) {
    if (at.current === i) return;
    at.current = i;
    resetPlays();
    setIndex(i);
    if (wantPlay.current) showOnLockScreen(opts.current.label(i), opts.current.artist, opts.current.album);
  }

  /** Plays ayah `i`; `fromStart` begins it again, otherwise a paused ayah goes on where it stopped. */
  function start(i: number, fromStart: boolean, replay = false) {
    if (i < 0 || i >= count()) return;
    const pair = setup();
    const s = src(i);
    // The next file was loaded in advance in the other element: switch to it, no loading gap.
    if (pair[active.current].dataset.src !== s && pair[1 - active.current].dataset.src === s) {
      active.current = 1 - active.current;
    }
    const el = pair[active.current];
    pair[1 - active.current].pause();
    const fresh = el.dataset.src !== s;
    load(el, s);
    const now = position(el);
    if (fresh || fromStart || el.ended || now < from(i) - 250 || now >= to(i)) seek(el, replay ? from(i) : entry(i));

    wantPlay.current = true;
    moveTo(i);
    setFailed(false);
    setFinished(false);
    setWaiting(true);
    announcePlay(opts.current.id);
    showOnLockScreen(opts.current.label(i), opts.current.artist, opts.current.album);
    el.play().then(
      () => prepare(i),
      (error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return; // replaced by a newer start
        stop();
        setFailed(true);
      },
    );
  }

  function stop() {
    wantPlay.current = false;
    players.current?.forEach((el) => el.pause());
    setPlaying(false);
    setWaiting(false);
  }

  /** Stops, with ayah `n` ready to play next. */
  function cue(n: number) {
    stop();
    if (n >= count()) finish();
    else moveTo(n);
  }

  function finish() {
    stop();
    resetPlays();
    setFinished(true);
    opts.current.onFinish?.();
  }

  function advanceFile() {
    const next = lastInFile(at.current) + 1;
    if (next >= count()) {
      if (repeatRef.current === "all") start(0, true);
      else finish();
    } else if (opts.current.stopEachAyah?.()) {
      cue(next);
    } else {
      start(next, true);
    }
  }

  /** The active file has reached the end of its last ayah: repeat if requested, go on with the next file, or finish. */
  function endOfFile() {
    if (shouldReplayAyah()) {
      if (continuous.current) {
        const el = players.current?.[active.current];
        if (el) {
          const targetMs = from(at.current);
          lastMs.current = targetMs;
          seek(el, targetMs);
          el.play().catch(() => undefined);
          return;
        }
      }
      start(at.current, true, true);
      return;
    }
    advanceFile();
  }

  /** Follows the recitation's clock: which ayah is being recited, and where to stop. */
  function tick() {
    const el = players.current?.[active.current];
    if (!el) return;
    // Only while reciting: after a stop or the end, the page's highlight is left as the player set it.
    if (!wantPlay.current || el.paused || el.seeking) return;
    const ms = position(el);
    let i = at.current;
    lastMs.current = ms;
    if (continuous.current) {
      const last = lastInFile(i);
      const ayahEnd = i < last ? from(i + 1) : to(last);
      if (ms >= ayahEnd) {
        if (shouldReplayAyah()) {
          const targetMs = from(i);
          lastMs.current = targetMs;
          seek(el, targetMs);
          return;
        }
        if (opts.current.stopEachAyah?.()) return cue(i + 1);
        if (i >= last) return advanceFile();
        moveTo(i + 1);
        i = i + 1;
      } else if (targetPlays() <= 1) {
        let k = i;
        while (k < last && ms >= from(k + 1)) k++;
        while (k > firstInFile(i) && ms < from(k)) k--;
        if (k !== i) {
          moveTo(k);
          i = k;
        }
      }
    }
    opts.current.onTick?.(i, ms);
  }

  // Every animation frame while playing, for smooth word highlighting. Background tabs pause animation frames;
  // `timeupdate` keeps the clock followed there.
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const loop = () => {
      tick();
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
    // tick() reads refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  /* ----------------------------- Controls ----------------------------- */

  function toggle() {
    if (wantPlay.current) stop();
    else if (finished) start(0, true);
    else start(at.current, false);
  }

  function go(step: number) {
    const i = Math.min(count() - 1, Math.max(0, at.current + step));
    if (i === at.current) return;
    setFinished(false);
    if (wantPlay.current) start(i, true);
    else {
      players.current?.forEach((el) => el.pause());
      moveTo(i);
    }
  }

  function changeSpeed(s: number) {
    speed.current = s;
    players.current?.forEach((el) => {
      el.defaultPlaybackRate = s;
      el.playbackRate = s;
    });
  }

  function changeRepeat(mode: RepeatMode) {
    repeatRef.current = mode;
    setRepeatState(mode);
    resetPlays();
  }

  return {
    index,
    playing,
    waiting,
    failed,
    finished,
    repeat,
    repeatStep,
    /** True when the ayat play from surah files, straight through */
    continuous: allClipped(items),
    toggle,
    pause: stop,
    go,
    /** Plays ayah `i` from its beginning */
    playFrom: (i: number) => {
      resetPlays();
      start(i, true);
    },
    changeSpeed,
    changeRepeat,
  };
}
