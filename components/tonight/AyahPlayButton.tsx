"use client";

import { useEffect, useId, useRef, useState } from "react";
import { PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { announcePlay, onOtherPlay, playFresh, wasInterrupted } from "./audio";

/** Plays the human recitation of one ayah only. */
export function AyahPlayButton({ url, label }: { url: string; label: string }) {
  const id = useId();
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => onOtherPlay(id, () => audio.current?.pause()), [id]);

  function toggle() {
    const el = audio.current;
    if (!el) return;
    if (el.paused) {
      setFailed(false);
      announcePlay(id);
      playFresh(el).catch((error: unknown) => {
        if (!wasInterrupted(error)) setFailed(true);
      });
    } else {
      el.pause();
    }
  }

  return (
    <span className="inline-flex items-center gap-2">
      <audio
        ref={audio}
        src={url}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => setFailed(true)}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? `Pause ${label}` : `Play ${label}`}
        className="neu-raised-sm neu-press grid h-11 w-11 cursor-pointer place-items-center rounded-full text-accent"
      >
        {playing ? <PauseIcon size={18} weight="fill" aria-hidden /> : <PlayIcon size={18} weight="fill" aria-hidden />}
      </button>
      {failed && <span className="text-xs text-muted">Audio unavailable</span>}
    </span>
  );
}
