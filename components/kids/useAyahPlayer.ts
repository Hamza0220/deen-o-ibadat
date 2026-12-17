"use client";

import { useEffect, useRef, useState } from "react";
import { playFresh, wasInterrupted } from "@/components/tonight/audio";
import type { KidsAudio } from "@/lib/kids/content";

/**
 * Plays one recited ayah (human recitation, never text-to-speech) and reports which word is being recited,
 * using the word timings from Quran Foundation. `playWord` plays just one word's segment of the same file.
 * Call play/playWord from a tap: browsers only allow sound after a user gesture.
 */
export function useAyahPlayer(audio: KidsAudio | null) {
  const element = useRef<HTMLAudioElement | null>(null);
  const frame = useRef(0);
  const stopAtMs = useRef<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [activeWord, setActiveWord] = useState<number | null>(null);

  // Stop the sound when the card or scene goes away.
  useEffect(() => {
    return () => {
      cancelAnimationFrame(frame.current);
      element.current?.pause();
    };
  }, []);

  function finish() {
    cancelAnimationFrame(frame.current);
    element.current?.pause();
    stopAtMs.current = null;
    setPlaying(false);
    setActiveWord(null);
  }

  function getElement(): HTMLAudioElement | null {
    if (!audio) return null;
    if (!element.current) {
      const el = new Audio(audio.url);
      el.preload = "auto";
      el.addEventListener("ended", finish);
      // Paused by the phone (a call, the lock screen): show Listen again
      el.addEventListener("pause", () => {
        if (el.paused) finish();
      });
      element.current = el;
    }
    return element.current;
  }

  function follow() {
    const el = element.current;
    if (!el || !audio) return;
    const ms = el.currentTime * 1000;
    if (stopAtMs.current !== null && ms >= stopAtMs.current) {
      finish();
      return;
    }
    const word = audio.timings.find(([, start, end]) => ms >= start && ms < end);
    setActiveWord(word ? word[0] : null);
    frame.current = requestAnimationFrame(follow);
  }

  function start(fromMs: number, untilMs: number | null) {
    const el = getElement();
    if (!el) return;
    cancelAnimationFrame(frame.current);
    stopAtMs.current = untilMs;
    if (el.error) el.load(); // fetch it again after a failure, before seeking
    el.currentTime = fromMs / 1000;
    setPlaying(true);
    playFresh(el).then(
      () => {
        frame.current = requestAnimationFrame(follow);
      },
      (error: unknown) => {
        if (!wasInterrupted(error)) finish();
      },
    );
  }

  /** The whole ayah from the beginning */
  function play() {
    start(0, null);
  }

  /** Only the segment of one word (1-based position), if the source has its timing */
  function playWord(position: number) {
    const timing = audio?.timings.find(([p]) => p === position);
    if (timing) start(timing[1], timing[2]);
  }

  function toggle() {
    if (playing) finish();
    else play();
  }

  return { available: audio !== null, playing, activeWord, play, playWord, toggle, stop: finish };
}

/**
 * One shared player for short clips from different files: the Urdu translation voice, or one opening letter
 * from a recitation. `play(id, url, fromMs, untilMs)` starts a clip; `playingId` says which clip is playing.
 */
export function useClipPlayer() {
  const element = useRef<HTMLAudioElement | null>(null);
  const timer = useRef(0);
  const [playingId, setPlayingId] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      window.clearTimeout(timer.current);
      element.current?.pause();
    };
  }, []);

  function stop() {
    window.clearTimeout(timer.current);
    element.current?.pause();
    setPlayingId(null);
  }

  function play(id: string, url: string, fromMs = 0, untilMs: number | null = null) {
    if (!element.current) {
      element.current = new Audio();
      element.current.preload = "auto";
      element.current.addEventListener("ended", () => setPlayingId(null));
      const created = element.current;
      created.addEventListener("pause", () => {
        if (created.paused) setPlayingId(null);
      });
    }
    const el = element.current;
    window.clearTimeout(timer.current);
    if (el.src !== url || el.error) el.src = url;
    el.currentTime = fromMs / 1000;
    setPlayingId(id);
    el.play().then(
      () => {
        if (untilMs !== null) timer.current = window.setTimeout(stop, untilMs - fromMs);
      },
      (error: unknown) => {
        if (!wasInterrupted(error)) setPlayingId(null);
      },
    );
  }

  function toggle(id: string, url: string, fromMs = 0, untilMs: number | null = null) {
    if (playingId === id) stop();
    else play(id, url, fromMs, untilMs);
  }

  return { playingId, play, toggle, stop };
}
