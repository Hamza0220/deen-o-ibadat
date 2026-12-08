"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { PauseIcon, PlayIcon, SkipBackIcon, SkipForwardIcon } from "@phosphor-icons/react";
import type { RecitedAyah, Reciter } from "@/lib/quran/recitation";
import { ReciterPicker, reciterLabel, useChosenRecitation } from "./reciter";
import {
  announcePlay,
  announceRecitePosition,
  onOtherPlay,
  onReciteFromRequest,
} from "@/components/tonight/audio";

const PLAYER_ID = "page-recitation";

/**
 * The page's recitation in the reciter the reader chose (Mishary al-Afasy unless they picked another).
 * The server sends the default reciter's audio; another reciter's is fetched when chosen.
 */
export function PageRecitation({
  ayat,
  reciters,
  defaultReciter,
  firstKey,
  lastKey,
  surahNames,
}: {
  ayat: RecitedAyah[];
  reciters: Reciter[];
  defaultReciter: { id: number; name: string };
  firstKey: string;
  lastKey: string;
  surahNames: Record<number, string>;
}) {
  const chosen = useChosenRecitation({
    defaultId: defaultReciter.id,
    defaultItems: ayat,
    query: `from=${firstKey}&to=${lastKey}`,
    field: "ayat",
  });
  const reciter = reciters.find((r) => r.id === chosen.id);
  const name = reciter ? reciterLabel(reciter) : defaultReciter.name;
  const picker = <ReciterPicker reciters={reciters} value={chosen.id} className="mt-3" />;

  if (!chosen.items) {
    return (
      <section aria-label="Listen to this page" className="neu-raised mt-4 p-4" aria-busy={chosen.loading}>
        <p className="text-sm text-muted" role="status">
          {chosen.failed ? `${name}'s recitation could not be loaded. Please choose another reciter.` : `Loading ${name}…`}
        </p>
        {picker}
      </section>
    );
  }
  // Keyed by reciter so a new voice starts from the page's first ayah.
  return <PagePlayer key={chosen.id} ayat={chosen.items} reciter={name} surahNames={surahNames} picker={picker} />;
}

/**
 * Plays the ayat of one mushaf page (a human recitation, one file per ayah)
 * and tells the page which ayah and word are being recited, using the word
 * timings from Quran Foundation (when the reciter has them). The page highlights them.
 */
function PagePlayer({
  ayat,
  reciter,
  surahNames,
  picker,
}: {
  ayat: RecitedAyah[];
  reciter: string;
  surahNames: Record<number, string>;
  picker: ReactNode;
}) {
  const timed = ayat.some((a) => a.words.length > 0);
  const audio = useRef<HTMLAudioElement>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [finished, setFinished] = useState(false);
  const wantPlay = useRef(false);
  const lastSent = useRef("");

  const ayah = ayat[index];
  const [surah, number] = (ayah?.key ?? "0:0").split(":").map(Number);

  function send(key: string | null, position: number | null) {
    const id = `${key}|${position}`;
    if (id === lastSent.current) return;
    lastSent.current = id;
    announceRecitePosition(key ? { key, position } : null);
  }

  function play() {
    const el = audio.current;
    if (!el) return;
    wantPlay.current = true;
    setFailed(false);
    setFinished(false);
    announcePlay(PLAYER_ID);
    el.play().catch(() => {
      wantPlay.current = false;
      setFailed(true);
    });
  }

  // Pause when another recitation starts; clear the highlight when leaving the page.
  useEffect(() => onOtherPlay(PLAYER_ID, () => audio.current?.pause()), []);
  useEffect(() => () => announceRecitePosition(null), []);

  // "Listen to this ayah" from the word sheet.
  useEffect(
    () =>
      onReciteFromRequest((key) => {
        const target = ayat.findIndex((a) => a.key === key);
        if (target < 0) return;
        wantPlay.current = true;
        if (target === index) {
          if (audio.current) audio.current.currentTime = 0;
          play();
        } else {
          setIndex(target);
        }
      }),
    [ayat, index],
  );

  // Load the ayah's file when it changes; keep playing if we were playing.
  useEffect(() => {
    const el = audio.current;
    if (!el || !ayah) return;
    el.src = ayah.url;
    if (wantPlay.current) play();
  }, [ayah]);

  /** Highlights the word being recited: the last word that has started, so nothing flickers between words. */
  function follow() {
    const el = audio.current;
    if (!el || !ayah) return;
    const ms = el.currentTime * 1000;
    let position: number | null = null;
    for (const [p, start] of ayah.words) if (start <= ms) position = p;
    send(ayah.key, position);
  }

  // Every animation frame while playing, for smooth word changes. Browsers stop
  // animation frames in background tabs; then `timeupdate` below keeps it going.
  useEffect(() => {
    if (!playing || !ayah) return;
    let frame = 0;
    const tick = () => {
      follow();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // follow() reads the current ayah and refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, ayah]);

  if (ayat.length === 0) {
    return (
      <div className="mt-4">
        <p className="text-center text-sm text-muted">Recitation is not available for this page right now.</p>
        {picker}
      </div>
    );
  }

  function toggle() {
    const el = audio.current;
    if (!el) return;
    if (el.paused) {
      if (finished && index > 0) {
        // Start the page again: the source effect plays the first ayah.
        wantPlay.current = true;
        setFinished(false);
        setIndex(0);
        return;
      }
      send(ayah.key, null);
      play();
    } else {
      wantPlay.current = false;
      el.pause();
    }
  }

  function go(step: number) {
    setFinished(false);
    setIndex((i) => Math.min(ayat.length - 1, Math.max(0, i + step)));
  }

  return (
    <section aria-label="Listen to this page" className="neu-raised mt-4 p-4">
      <audio
        ref={audio}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={follow}
        onError={() => {
          wantPlay.current = false;
          setFailed(true);
          setPlaying(false);
        }}
        onEnded={() => {
          if (index < ayat.length - 1) {
            setIndex(index + 1);
          } else {
            wantPlay.current = false;
            setFinished(true);
            send(null, null);
          }
        }}
      />
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Pause recitation" : "Play recitation of this page"}
          className="metal-gold grid h-12 w-12 shrink-0 cursor-pointer place-items-center rounded-full"
        >
          {playing ? <PauseIcon size={22} weight="fill" aria-hidden /> : <PlayIcon size={22} weight="fill" aria-hidden />}
        </button>
        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="truncate text-sm font-semibold">
            {finished ? "End of this page" : `${surahNames[surah] ?? `Surah ${surah}`} · Ayah ${number}`}
          </p>
          <p className="truncate text-xs text-muted">
            {reciter} · {timed ? "the ayah and word are highlighted as they are recited" : "the ayah is highlighted as it is recited"}
          </p>
        </div>
        <div className="flex shrink-0 gap-1.5">
          <button
            type="button"
            onClick={() => go(-1)}
            disabled={index === 0}
            aria-label="Previous ayah"
            className="neu-raised-sm neu-press grid h-11 w-11 cursor-pointer place-items-center disabled:cursor-not-allowed disabled:opacity-50"
          >
            {/* Right-to-left book: the previous ayah is to the right. */}
            <SkipForwardIcon size={16} weight="fill" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            disabled={index === ayat.length - 1}
            aria-label="Next ayah"
            className="neu-raised-sm neu-press grid h-11 w-11 cursor-pointer place-items-center disabled:cursor-not-allowed disabled:opacity-50"
          >
            <SkipBackIcon size={16} weight="fill" aria-hidden />
          </button>
        </div>
      </div>
      {failed && (
        <p role="alert" className="mt-3 text-sm text-muted">
          The recitation could not be played. Please check your connection and try again.
        </p>
      )}
      {picker}
    </section>
  );
}
