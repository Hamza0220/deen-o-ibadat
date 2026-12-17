"use client";

import { useEffect, useId, useRef, useState } from "react";
import { PauseIcon, PlayIcon, SpinnerGapIcon } from "@phosphor-icons/react";
import { announcePlay, onOtherPlay, playFresh, wasInterrupted } from "@/components/tonight/audio";
import { cn } from "@/lib/cn";

/**
 * Plays the human recitation of one or more ayat in order (one file per ayah, from Quran Foundation), for the
 * landing page. Only one player sounds at a time across the app. Never text-to-speech.
 */
export function LandingListen({
  urls,
  label,
  reciter,
  variant = "inline",
  className,
}: {
  urls: string[];
  /** What is recited, e.g. "Quran 2:185" or "Surah Al-Qadr" */
  label: string;
  reciter: string;
  /** inline: under an ayah. glass: the floating card in the hero. */
  variant?: "inline" | "glass";
  className?: string;
}) {
  const id = useId();
  const audio = useRef<HTMLAudioElement>(null);
  const index = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => onOtherPlay(id, () => audio.current?.pause()), [id]);

  if (urls.length === 0) return null;

  function start(i: number) {
    const el = audio.current;
    if (!el) return;
    index.current = i;
    el.src = urls[i];
    setLoading(true);
    announcePlay(id);
    el.play().catch((error: unknown) => {
      setLoading(false);
      if (!wasInterrupted(error)) setFailed(true);
    });
  }

  function toggle() {
    const el = audio.current;
    if (!el) return;
    setFailed(false);
    if (!el.paused) return el.pause();
    if (el.getAttribute("src") && !el.ended) {
      announcePlay(id);
      playFresh(el).catch((error: unknown) => {
        setLoading(false);
        if (!wasInterrupted(error)) setFailed(true);
      });
    } else {
      start(0);
    }
  }

  function onEnded() {
    const next = index.current + 1;
    if (next < urls.length) return start(next);
    setPlaying(false);
    setProgress(0);
    index.current = 0;
    audio.current?.removeAttribute("src");
  }

  function onTime() {
    const el = audio.current;
    if (!el || !el.duration) return;
    setProgress((index.current + el.currentTime / el.duration) / urls.length);
  }

  const Icon = loading ? SpinnerGapIcon : playing ? PauseIcon : PlayIcon;
  const action = playing ? `Pause ${label}` : `Listen to ${label}`;

  return (
    <div
      className={cn(
        "flex items-center gap-3",
        variant === "glass" ? "glass rounded-3xl p-4 text-left" : "neu-raised-sm px-3 py-2.5",
        className,
      )}
    >
      <audio
        ref={audio}
        preload="none"
        onPlaying={() => {
          setLoading(false);
          setPlaying(true);
        }}
        onPause={() => {
          setPlaying(false);
          setLoading(false);
        }}
        onWaiting={() => setLoading(true)}
        onTimeUpdate={onTime}
        onEnded={onEnded}
        onError={() => {
          setLoading(false);
          setPlaying(false);
          setFailed(true);
        }}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={action}
        title={action}
        className="metal-gold grid size-11 shrink-0 cursor-pointer place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <Icon size={18} weight="fill" className={loading ? "motion-safe:animate-spin" : ""} aria-hidden />
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{failed ? "Recitation could not be loaded" : `Listen · ${label}`}</p>
        <p className="truncate text-xs text-muted">{reciter}</p>
        <div className="neu-inset mt-1.5 h-1.5 overflow-hidden rounded-full" aria-hidden>
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#e2b04a] to-[#b97f21] transition-[width] duration-300"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
