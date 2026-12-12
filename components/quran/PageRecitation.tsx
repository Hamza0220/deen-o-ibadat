"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ArrowLeftIcon, PauseIcon, PlayIcon, RepeatIcon, SkipBackIcon, SkipForwardIcon } from "@phosphor-icons/react";
import type { RecitedAyah, Reciter } from "@/lib/quran/recitation";
import { cn } from "@/lib/cn";
import { ReciterPicker, reciterLabel, useChosenRecitation } from "./reciter";
import { announceRecitePosition, consumeAutoAdvance, markAutoAdvance, onReciteFromRequest } from "@/components/tonight/audio";
import { useRecitation, type RepeatMode } from "./useRecitation";

const PLAYER_ID = "page-recitation";
const AUTO_NEXT_KEY = "dio:v1:auto-next-page";
const AUTO_NEXT_EVENT = "dio-auto-next-page-change";
const SPEEDS = [1, 1.25] as const;

const REPEAT_OPTIONS: { id: RepeatMode; label: string; title: string }[] = [
  { id: "off", label: "1×", title: "Play once" },
  { id: "3", label: "3×", title: "Repeat each ayah 3 times" },
  { id: "5", label: "5×", title: "Repeat each ayah 5 times" },
  { id: "ayah", label: "∞ Ayah", title: "Loop current ayah" },
  { id: "all", label: "∞ Page", title: "Loop entire page" },
];

function readAutoNext(): boolean {
  try {
    return window.localStorage.getItem(AUTO_NEXT_KEY) === "on";
  } catch {
    return false;
  }
}

function subscribeAutoNext(onChange: () => void) {
  const onStorage = (e: StorageEvent) => e.key === AUTO_NEXT_KEY && onChange();
  window.addEventListener(AUTO_NEXT_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(AUTO_NEXT_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function saveAutoNext(on: boolean) {
  try {
    window.localStorage.setItem(AUTO_NEXT_KEY, on ? "on" : "off");
  } catch {
    // Storage blocked: preference still triggers via event.
  }
  window.dispatchEvent(new Event(AUTO_NEXT_EVENT));
}

/**
 * The page's recitation in the reciter the reader chose (Mishary al-Afasy unless they picked another).
 * The server sends the default reciter's audio; another reciter's is fetched when chosen.
 */
export function PageRecitation({
  layout,
  page,
  totalPages,
  ayat,
  reciters,
  defaultReciter,
  firstKey,
  lastKey,
  surahNames,
}: {
  layout: string;
  page: number;
  totalPages: number;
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
  return (
    <PagePlayer
      key={chosen.id}
      layout={layout}
      page={page}
      totalPages={totalPages}
      ayat={chosen.items}
      reciter={name}
      surahNames={surahNames}
      picker={picker}
    />
  );
}

/**
 * Plays the ayat of one mushaf page (a human recitation) and tells the page which ayah and word are being recited,
 * using the word timings from Quran Foundation (when the reciter has them). The page highlights them.
 * The surah's own continuous recording plays straight through, so the recitation runs on from ayah to ayah.
 */
function PagePlayer({
  layout,
  page,
  totalPages,
  ayat,
  reciter,
  surahNames,
  picker,
}: {
  layout: string;
  page: number;
  totalPages: number;
  ayat: RecitedAyah[];
  reciter: string;
  surahNames: Record<number, string>;
  picker: ReactNode;
}) {
  const router = useRouter();
  const timed = ayat.some((a) => (a.clip?.words ?? a.words).length > 0);
  const lastSent = useRef("");
  const autoNext = useSyncExternalStore(subscribeAutoNext, readAutoNext, () => false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);

  function send(key: string | null, position: number | null) {
    const id = `${key}|${position}`;
    if (id === lastSent.current) return;
    lastSent.current = id;
    announceRecitePosition(key ? { key, position } : null);
  }

  const label = (i: number) => {
    const [s, a] = (ayat[i]?.key ?? "0:0").split(":").map(Number);
    return `${surahNames[s] ?? `Surah ${s}`} · Ayah ${a}`;
  };

  /** Highlights the word being recited: the last word that has started, so nothing flickers between words. */
  function follow(i: number, ms: number) {
    const ayah = ayat[i];
    if (!ayah) return;
    // Word timings are in the clock of the file playing: the surah's file (clip) or the ayah's own file.
    const words = player.continuous ? (ayah.clip?.words ?? []) : ayah.words;
    let position: number | null = null;
    for (const [p, start] of words) if (start <= ms) position = p;
    send(ayah.key, position);
  }

  const player = useRecitation(ayat, {
    id: PLAYER_ID,
    label,
    artist: reciter,
    album: "Deen o Ibadat · Quran",
    onTick: follow,
    onFinish: () => {
      send(null, null);
      if (readAutoNext() && page < totalPages) {
        markAutoAdvance();
        router.push(`/quran/${layout}/${page + 1}`, { transitionTypes: ["nav-back"] });
      }
    },
  });
  const { index, playing, failed, finished, repeat, repeatStep, go } = player;

  // Clear the highlight when leaving the page.
  useEffect(() => () => announceRecitePosition(null), []);

  // Auto-start from the first ayah when we just arrived from the previous page via "Auto next page".
  useEffect(() => {
    if (ayat.length > 0 && consumeAutoAdvance()) {
      player.playFrom(0);
    }
    // Run once when this PagePlayer mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // "Listen to this ayah" from the word sheet or page translation card.
  useEffect(
    () =>
      onReciteFromRequest((key) => {
        const target = ayat.findIndex((a) => a.key === key);
        if (target >= 0) player.playFrom(target);
      }),
    [ayat, player],
  );

  const ayah = ayat[index];
  const [surah, number] = (ayah?.key ?? "0:0").split(":").map(Number);

  if (ayat.length === 0) {
    return (
      <div className="mt-4">
        <p className="text-center text-sm text-muted">Recitation is not available for this page right now.</p>
        {picker}
      </div>
    );
  }

  function toggle() {
    if (!playing && ayah) send(ayah.key, null);
    player.toggle();
  }

  function changeSpeed(s: (typeof SPEEDS)[number]) {
    setSpeed(s);
    player.changeSpeed(s);
  }

  const repeatCounter = repeat === "3" || repeat === "5" ? ` (${repeatStep}/${repeat})` : "";

  return (
    <section aria-label="Listen to this page" className="neu-raised mt-4 p-4">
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
            {finished ? "End of this page" : `${surahNames[surah] ?? `Surah ${surah}`} · Ayah ${number}${repeatCounter}`}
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

      {/* Hifz repeat, speed, and auto-next-page controls */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div role="radiogroup" aria-label="Repeat mode" className="neu-inset flex flex-wrap items-center gap-0.5 p-1">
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
                "min-h-9 cursor-pointer rounded-[0.6rem] px-2.5 text-xs font-semibold",
                repeat === opt.id ? "neu-raised-sm text-accent" : "text-muted hover:text-text",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div role="radiogroup" aria-label="Playback speed" className="neu-inset flex gap-0.5 p-1">
            {SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={speed === s}
                onClick={() => changeSpeed(s)}
                className={cn(
                  "min-h-9 cursor-pointer rounded-[0.6rem] px-2.5 text-xs font-semibold",
                  speed === s ? "neu-raised-sm text-accent" : "text-muted hover:text-text",
                )}
              >
                {s}×
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-pressed={autoNext && repeat !== "all"}
            disabled={page >= totalPages || repeat === "all"}
            onClick={() => saveAutoNext(!autoNext)}
            title={
              repeat === "all"
                ? "Turn off page loop to auto-advance"
                : page >= totalPages
                  ? "Last page of the Quran"
                  : "Continue automatically to the next page when finished"
            }
            className={cn(
              "neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50",
              autoNext && repeat !== "all" ? "text-accent" : "text-muted hover:text-text",
            )}
          >
            <ArrowLeftIcon size={14} weight="bold" aria-hidden />
            <span>Auto next page</span>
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
