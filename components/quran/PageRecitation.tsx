"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { PauseIcon, PlayIcon, SkipBackIcon, SkipForwardIcon } from "@phosphor-icons/react";
import type { RecitedAyah, Reciter } from "@/lib/quran/recitation";
import { ReciterPicker, reciterLabel, useChosenRecitation } from "./reciter";
import { announceRecitePosition, onReciteFromRequest } from "@/components/tonight/audio";
import { useRecitation } from "./useRecitation";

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
 * Plays the ayat of one mushaf page (a human recitation) and tells the page which ayah and word are being recited,
 * using the word timings from Quran Foundation (when the reciter has them). The page highlights them.
 * The surah's own continuous recording plays straight through, so the recitation runs on from ayah to ayah.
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
  const timed = ayat.some((a) => (a.clip?.words ?? a.words).length > 0);
  const lastSent = useRef("");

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
    onFinish: () => send(null, null),
  });
  const { index, playing, failed, finished, go } = player;

  // Clear the highlight when leaving the page.
  useEffect(() => () => announceRecitePosition(null), []);

  // "Listen to this ayah" from the word sheet.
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
