"use client";

import { useEffect, useId, useRef, useState } from "react";
import { PauseIcon, SpeakerHighIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { announcePlay, onOtherPlay, wasInterrupted } from "@/components/tonight/audio";
import { cn } from "@/lib/cn";

const RECITER_KEY = "dio:v1:reciter";
const DEFAULT_RECITER_ID = 7;

const urlCache = new Map<string, Promise<string>>();

function readChosenReciterId(): number {
  try {
    const n = Number(window.localStorage.getItem(RECITER_KEY));
    return Number.isInteger(n) && n > 0 ? n : DEFAULT_RECITER_ID;
  } catch {
    return DEFAULT_RECITER_ID;
  }
}

function fetchSingleAyahUrl(ayahKey: string, reciterId: number): Promise<string> {
  const cacheKey = `${reciterId}:${ayahKey}`;
  let pending = urlCache.get(cacheKey);
  if (!pending) {
    pending = fetch(
      `/api/quran/recitation?reciter=${reciterId}&from=${encodeURIComponent(ayahKey)}&to=${encodeURIComponent(ayahKey)}`,
    )
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { ayat?: { key: string; url: string }[] };
        const url = data.ayat?.[0]?.url;
        if (!url) throw new Error("missing_audio");
        return url;
      })
      .catch((error: unknown) => {
        urlCache.delete(cacheKey);
        throw error;
      });
    urlCache.set(cacheKey, pending);
  }
  return pending;
}

/**
 * Plays human recitation of one ayah from Quran Foundation (in the reader's
 * chosen reciter, defaulting to Mishary Rashid al-Afasy). Coordinates with all
 * other players in the app so only one recitation plays at a time.
 */
export function SingleAyahAudioButton({ ayahKey, className }: { ayahKey: string; className?: string }) {
  const instanceId = useId();
  const playerId = `single-ayah-${ayahKey}-${instanceId}`;
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mountedRef = useRef(true);
  const ticketRef = useRef(0);

  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [needsInternet, setNeedsInternet] = useState(false);

  function createElement(): HTMLAudioElement {
    const el = new Audio();
    el.preload = "auto";
    el.addEventListener("playing", () => {
      if (mountedRef.current) setPlaying(true);
    });
    el.addEventListener("pause", () => {
      if (mountedRef.current) setPlaying(false);
    });
    el.addEventListener("ended", () => {
      if (mountedRef.current) setPlaying(false);
    });
    el.addEventListener("error", () => {
      if (mountedRef.current) {
        setPlaying(false);
        setFailed(true);
      }
    });
    el.load(); // touched by the tap, so it may play once the address arrives
    audioRef.current = el;
    return el;
  }

  async function togglePlay() {
    if (loading) return;
    if (playing && audioRef.current) {
      ticketRef.current += 1;
      audioRef.current.pause();
      setPlaying(false);
      return;
    }

    const ticket = ++ticketRef.current;
    setFailed(false);
    setNeedsInternet(false);
    setLoading(true);
    announcePlay(playerId);

    // The element is made now, inside the tap and before waiting for the file's address: iPhones refuse to play an
    // element that was created after a network wait.
    const audio = audioRef.current ?? createElement();

    try {
      const reciterId = readChosenReciterId();
      const url = await fetchSingleAyahUrl(ayahKey, reciterId);
      if (!mountedRef.current || ticketRef.current !== ticket) return;

      audio.src = url; // setting it again also retries a file that failed last time
      await audio.play();
    } catch (error) {
      if (mountedRef.current && ticketRef.current === ticket && !wasInterrupted(error)) {
        setPlaying(false);
        setFailed(true);
        setNeedsInternet(typeof navigator !== "undefined" && !navigator.onLine);
      }
    } finally {
      if (mountedRef.current && ticketRef.current === ticket) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    mountedRef.current = true;
    const off = onOtherPlay(playerId, () => {
      ticketRef.current += 1;
      audioRef.current?.pause();
      setPlaying(false);
      setLoading(false);
    });
    return () => {
      mountedRef.current = false;
      ticketRef.current += 1;
      off();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [playerId]);

  return (
    <button
      type="button"
      onClick={() => void togglePlay()}
      aria-label={playing ? `Pause recitation of ayah ${ayahKey}` : `Listen to recitation of ayah ${ayahKey}`}
      className={cn(
        "neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold",
        playing ? "text-accent" : failed ? "text-danger" : "text-muted hover:text-text",
        className,
      )}
    >
      {playing ? (
        <>
          <PauseIcon size={15} weight="fill" aria-hidden />
          <span>Pause</span>
        </>
      ) : failed ? (
        <>
          <WarningCircleIcon size={15} aria-hidden />
          <span>{needsInternet ? "Audio needs internet" : "Retry audio"}</span>
        </>
      ) : (
        <>
          <SpeakerHighIcon size={15} weight={loading ? "fill" : "regular"} aria-hidden />
          <span>{loading ? "Loading…" : "Listen"}</span>
        </>
      )}
    </button>
  );
}
