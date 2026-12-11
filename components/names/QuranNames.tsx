"use client";

import { useState } from "react";
import { CircleNotchIcon, PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { Stars } from "@/components/kids/Scenery";
import { useRecitation } from "@/components/quran/useRecitation";
import { cn } from "@/lib/cn";
import type { AllahName } from "@/lib/names";
import type { NamedAyah, NamedWord } from "@/lib/names-quran";

/**
 * The names of Allah as the Quran itself recites them, at the end of Surah Al-Hashr (59:22-24). Press play and the
 * Qari's recitation (a human voice, never text-to-speech) runs through the three ayat; the word being recited is
 * lit, and each name appears large, with its meaning from the Tirmidhi list, the moment it is heard.
 */

type Props = {
  ayat: NamedAyah[];
  names: AllahName[];
  reciter: string;
  translations: { en: string; ur: string };
};

const PLAYER_ID = "names-al-hashr";

/** Arabic-Indic digits for the ayah number, e.g. 22 -> ٢٢ */
const arabicNumber = (n: string) => Number(n).toLocaleString("ar-EG");

export function QuranNames({ ayat, names, reciter, translations }: Props) {
  /** "ayah:position" of the word being recited, e.g. "1:4" */
  const [active, setActive] = useState<string | null>(null);
  /** The last name heard (stays until the next one) */
  const [heard, setHeard] = useState<NamedWord | null>(null);

  function follow(i: number, ms: number) {
    let position: number | null = null;
    for (const [p, start] of ayat[i].audio.timings) if (start <= ms) position = p;
    setActive(position === null ? null : `${i}:${position}`);
    const word = ayat[i].words.find((w) => w.position === position);
    if (word?.name) setHeard(word);
  }

  const player = useRecitation(
    ayat.map((a) => ({ key: a.key, url: a.audio.url })),
    {
      id: PLAYER_ID,
      label: (i) => `Al-Hashr ${ayat[i].key}`,
      artist: reciter,
      album: "Deen o Ibadat · Names of Allah",
      onTick: follow,
      onFinish: () => setActive(null),
    },
  );

  function listen() {
    // Starting again after the end: the last name of the previous listen should not wait on screen
    if (player.finished) setHeard(null);
    player.toggle();
  }

  const name = heard ? names.find((n) => n.n === heard.name) : undefined;
  const count = new Set(ayat.flatMap((a) => a.words.flatMap((w) => (w.name ? [w.name] : [])))).size;

  return (
    <section
      aria-labelledby="names-quran"
      className="relative isolate overflow-hidden rounded-[2rem] bg-[linear-gradient(170deg,#0b1026_0%,#1b1d52_45%,#3d2f72_100%)] px-4 pb-7 pt-8 text-[#fff8e6] shadow-[0_30px_70px_-30px_rgba(11,16,38,0.9)] sm:px-8 sm:pt-10"
    >
      <Stars className="pointer-events-none absolute inset-0 -z-10 opacity-70" count={36} />

      <p className="text-center text-xs font-semibold uppercase tracking-[0.3em] text-[#f5c451]">
        Surah Al-Hashr 59:22&ndash;24
      </p>
      <h2 id="names-quran" className="font-display-tight mt-2 text-center text-2xl font-semibold sm:text-3xl">
        Hear the names in the Quran{" "}
        <span lang="ur" className="urdu-text block text-xl font-normal text-white/80 sm:text-2xl">
          قرآن میں اللہ کے نام سنیں
        </span>
      </h2>
      <p className="mx-auto mt-2 max-w-xl text-center text-sm leading-6 text-white/75">
        Press play: as the Qari recites, each of the {count} names in these ayat appears large, with its meaning.
      </p>

      {/* The name just recited */}
      <div aria-live="polite" className="mt-4 flex min-h-56 flex-col items-center justify-center text-center sm:min-h-64">
        {heard && name ? (
          <div key={`${heard.name}-${heard.text}`} className="name-in">
            <p
              lang="ar"
              dir="rtl"
              translate="no"
              className="quran-text name-gold py-3 text-[clamp(3.75rem,18vw,7.5rem)] leading-[1.5]"
            >
              {heard.text}
            </p>
            <p className="text-2xl font-semibold tracking-wide">{name.translit}</p>
            <p className="mt-1 text-lg text-white/85">
              {name.ur && (
                <span data-tr-lang="ur" lang="ur" className="urdu-text text-2xl">
                  {name.ur}
                </span>
              )}
              <span data-tr-lang="en">{name.en}</span>
              {!name.ur && <span data-tr-lang="ur">{name.en}</span>}
            </p>
            <p className="mt-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#f5c451]">
              Name {name.n} of 99
            </p>
          </div>
        ) : (
          <p className="text-sm text-white/60">The names will appear here as they are recited.</p>
        )}
      </div>

      <div className="mt-2 flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={listen}
          aria-pressed={player.playing}
          className="flex min-h-14 items-center gap-2 rounded-full bg-[#f5c451] px-7 font-semibold text-[#1c1917] shadow-[0_12px_28px_-10px_rgba(245,196,81,0.9)] transition active:scale-95"
        >
          {player.waiting ? (
            <CircleNotchIcon size={22} className="animate-spin" aria-hidden />
          ) : player.playing ? (
            <PauseIcon size={22} weight="fill" aria-hidden />
          ) : (
            <PlayIcon size={22} weight="fill" aria-hidden />
          )}
          {player.playing ? "Pause" : "Listen"}
          <span lang="ur" className="urdu-text text-base font-normal">
            {player.playing ? "روکیں" : "سنیں"}
          </span>
        </button>
        {player.failed && <p className="text-sm text-[#ffb4a8]">The recitation could not be loaded. Please try again.</p>}
      </div>

      {/* The ayat, the word being recited lit and the names in gold */}
      <div lang="ar" dir="rtl" translate="no" className="quran-text mt-7 text-center text-2xl leading-[2.4] sm:text-3xl">
        {ayat.map((a, i) => (
          <span key={a.key}>
            {a.words.map((w) => (
              <span key={w.position}>
                <span
                  className={cn(
                    "rounded-lg px-0.5 transition-colors duration-150",
                    w.name !== null && "text-[#ffe08a]",
                    active === `${i}:${w.position}` && "bg-[#f5c451] text-[#1c1917]",
                  )}
                >
                  {w.text}
                </span>{" "}
              </span>
            ))}
            <span aria-label={`Ayah ${a.key}`} className="mx-1 text-lg text-[#f5c451]">
              ﴿{arabicNumber(a.key.split(":")[1])}﴾
            </span>{" "}
          </span>
        ))}
      </div>

      {/* The meaning of the ayat, from the translations named below */}
      <div className="mx-auto mt-5 grid max-w-2xl gap-2 text-center text-sm leading-6 text-white/80">
        {ayat.map((a, i) => (
          <p key={a.key} className={cn(player.playing && player.index === i && "text-white")}>
            <span data-tr-lang="ur" lang="ur" className="urdu-text text-base">
              {a.urdu}
            </span>
            <span data-tr-lang="en">{a.english}</span> <span className="text-white/50">({a.key})</span>
          </p>
        ))}
      </div>

      <p className="mt-5 text-center text-xs leading-5 text-white/55">
        Recited by {reciter}, via Quran Foundation. Translations: {translations.en} (English), {translations.ur}{" "}
        (Urdu). Meanings of the names: Jami&apos; at-Tirmidhi 3507.
      </p>
    </section>
  );
}
