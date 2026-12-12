"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { onRecitePosition, type RecitePosition } from "@/components/tonight/audio";
import type { MushafRow } from "@/lib/quran/mushaf";
import { FONT_URLS, type MushafConfig } from "@/lib/quran/mushaf-config";
import { cn } from "@/lib/cn";
import { WordSheet, type SelectedWord } from "./WordSheet";

/**
 * Renders one mushaf page line by line.
 * Quran fonts come from the Quran Foundation CDN. Text is shown only after its
 * font has loaded: QCF glyph codes and IndoPak waqf marks are wrong in any
 * other font (Quran Foundation font-rendering docs).
 *
 * Tap (or Enter on) a word to see its meaning. Arrow keys move between words
 * (right to left). While the page recitation plays, the ayah and the word
 * being recited are highlighted.
 */

const UTHMANI_FAMILY = "DIO Uthmanic Hafs";
const INDOPAK_FAMILY = "DIO IndoPak Nastaleeq";
const loaded = new Map<string, Promise<unknown>>();

/** Writes a number in Urdu digits (IndoPak pages) or Arabic digits (Uthmani pages). */
function localDigits(n: number, urdu: boolean): string {
  const zero = urdu ? 0x06f0 : 0x0660;
  return String(n).replace(/[0-9]/g, (d) => String.fromCharCode(zero + Number(d)));
}

function loadFont(family: string, url: string): Promise<unknown> {
  const existing = loaded.get(family);
  if (existing) return existing;
  const face = new FontFace(family, `url(${url}) format("woff2")`, { display: "block" });
  const promise = face.load().then((f) => {
    document.fonts.add(f);
    return f;
  });
  loaded.set(family, promise);
  // Allow a retry if it failed.
  promise.catch(() => loaded.delete(family));
  return promise;
}

function fontsFor(config: MushafConfig, page: number): { main: string; needed: [string, string][] } {
  if (config.font.type === "per-page") {
    const family = `DIO QCF ${config.font.version} p${page}`;
    return {
      main: family,
      needed: [
        [family, FONT_URLS.page(config.font.version, page)],
        [UTHMANI_FAMILY, FONT_URLS.uthmani], // verse-end markers and bismillah
      ],
    };
  }
  if (config.font.family === "indopak") {
    return { main: INDOPAK_FAMILY, needed: [[INDOPAK_FAMILY, FONT_URLS.indopak]] };
  }
  return { main: UTHMANI_FAMILY, needed: [[UTHMANI_FAMILY, FONT_URLS.uthmani]] };
}

export function MushafPage({
  config,
  page,
  rows,
  chapterNames,
  bismillah,
}: {
  config: MushafConfig;
  page: number;
  rows: MushafRow[];
  chapterNames: Record<number, { arabic: string; simple: string }>;
  bismillah: { uthmani: string; indopak: string };
}) {
  const { main, needed } = fontsFor(config, page);
  const [state, setState] = useState<{ key: string; status: "loading" | "ready" | "error" }>({
    key: "",
    status: "loading",
  });
  const fontKey = needed.map(([family]) => family).join("|");
  const status = state.key === fontKey ? state.status : "loading";

  const pageRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<SelectedWord | null>(null);
  const [focusIndex, setFocusIndex] = useState(0);
  const [reciting, setReciting] = useState<RecitePosition>(null);
  const closeSheet = useCallback(() => setSelected(null), []);

  useEffect(() => onRecitePosition(setReciting), []);

  /** Arrow keys walk the words (right to left); Enter or Space opens the meaning. */
  function onWordKey(event: React.KeyboardEvent<HTMLElement>) {
    const target = event.target as HTMLElement;
    const index = Number(target.dataset.word);
    if (!target.dataset.word || !Number.isInteger(index)) return;
    const moves: Record<string, number> = { ArrowLeft: index + 1, ArrowRight: index - 1, Home: 0, End: Infinity };
    if (event.key in moves) {
      event.preventDefault();
      event.stopPropagation(); // the reader uses the arrow keys for pages, but not while on a word
      const words = pageRef.current?.querySelectorAll<HTMLElement>("[data-word]");
      if (!words?.length) return;
      const next = Math.min(words.length - 1, Math.max(0, moves[event.key]));
      setFocusIndex(next);
      words[next].focus();
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      target.click();
    }
  }

  useEffect(() => {
    let cancelled = false;
    Promise.all(needed.map(([family, url]) => loadFont(family, url)))
      .then(() => !cancelled && setState({ key: fontKey, status: "ready" }))
      .catch(() => !cancelled && setState({ key: fontKey, status: "error" }));
    return () => {
      cancelled = true;
    };
    // `needed` is derived from fontKey, so fontKey is the real dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fontKey]);

  const isQcf = config.font.type === "per-page";
  const isIndopak = config.font.type === "single" && config.font.family === "indopak";
  const bismillahText = isIndopak ? bismillah.indopak : bismillah.uthmani;
  const bismillahFamily = isIndopak ? INDOPAK_FAMILY : UTHMANI_FAMILY;
  const centered = page <= 2;
  let wordIndex = 0; // tappable words in reading order, for keyboard focus

  // Tajweed V4 fonts carry 3 colour palettes (0 light, 1 dark, 2 sepia).
  // Quran Foundation docs: pick one with @font-palette-values per font family.
  const isTajweed = config.font.type === "per-page" && config.font.version === "v4";
  const paletteCss = isTajweed
    ? `@font-palette-values --dio-tj-dark-${page}{font-family:"${main}";base-palette:1}` +
      `@font-palette-values --dio-tj-sepia-${page}{font-family:"${main}";base-palette:2}` +
      `html[data-theme="dark"] .tj-p${page}{font-palette:--dio-tj-dark-${page}}` +
      `html[data-theme="sepia"] .tj-p${page}{font-palette:--dio-tj-sepia-${page}}`
    : null;

  if (status === "error") {
    return (
      <div className="neu-inset px-5 py-10 text-center text-sm text-muted">
        The Quran font for this page could not be loaded. Please check your connection and try again.
      </div>
    );
  }

  return (
    <div
      ref={pageRef}
      lang="ar"
      dir="rtl"
      translate="no"
      onKeyDown={onWordKey}
      className={cn("mushaf-page", isTajweed && `tj-p${page}`)}
      style={{ ["--mushaf-scale" as string]: config.scale }}
      aria-busy={status === "loading"}
    >
      {paletteCss && <style>{paletteCss}</style>}
      {status === "loading" ? (
        <div aria-label="Loading page">
          {/* Same line heights as the real page, so nothing jumps when the font arrives. */}
          {Array.from({ length: config.lines }, (_, i) => (
            <div key={i} className="mushaf-line">
              <span className="neu-inset block h-[55%] min-h-2 w-full motion-safe:animate-pulse" />
            </div>
          ))}
        </div>
      ) : (
        rows.map((row) => {
          if (row.type === "surah-name") {
            const name = chapterNames[row.chapter];
            return (
              <div key={`n-${row.line}`} className="mushaf-surah">
                <span className="mushaf-surah-ar">{name?.arabic}</span>
                <span className="mushaf-surah-en" dir="ltr" lang="en">
                  Surah {name?.simple}
                </span>
              </div>
            );
          }
          if (row.type === "bismillah") {
            return (
              <div key={`b-${row.line}`} className="mushaf-line justify-center" style={{ fontFamily: bismillahFamily }}>
                {bismillahText}
              </div>
            );
          }
          return (
            <div
              key={`l-${row.line}`}
              className={cn("mushaf-line", (centered || row.centered) && "justify-center gap-[0.3em]")}
              style={{ fontFamily: main }}
            >
              {row.words.map((word, i) => {
                const inAyah = reciting?.key === word.verseKey;
                if (word.type !== "word") {
                  const ruku = word.ruku;
                  return (
                    <span
                      key={i}
                      data-verse={word.verseKey}
                      className={cn(word.type === "end" && "mushaf-end", ruku && "has-ruku", inAyah && "is-reciting-ayah")}
                      style={word.type === "end" && isQcf ? { fontFamily: UTHMANI_FAMILY } : undefined}
                    >
                      {word.text}
                      {/* Ruku end: "ع" above the verse-end marker and the surah's ruku number
                          below it, placed absolutely so the printed line breaks stay the same.
                          IndoPak text already carries its own "ع" sign, so only the number is added. */}
                      {ruku && !isIndopak && (
                        <span className="mushaf-ruku-sign" style={{ fontFamily: UTHMANI_FAMILY }} aria-hidden>
                          ع
                        </span>
                      )}
                      {ruku && (
                        <span className="mushaf-ruku-n" style={{ fontFamily: bismillahFamily }} aria-hidden>
                          {localDigits(ruku.surahRuku, isIndopak)}
                        </span>
                      )}
                      {ruku && (
                        <span className="sr-only" lang="en" dir="ltr">
                          {`End of ruku ${ruku.surahRuku} of ${ruku.surahRukus} of this surah, ${ruku.versesCount} ayat, ruku ${ruku.juzRuku} of juz ${ruku.juz}.`}
                        </span>
                      )}
                    </span>
                  );
                }
                const index = wordIndex++;
                const isSelected = selected?.key === word.verseKey && selected.position === word.position;
                return (
                  <span
                    key={i}
                    data-verse={word.verseKey}
                    data-word={index}
                    role="button"
                    tabIndex={index === focusIndex ? 0 : -1}
                    aria-pressed={isSelected}
                    onClick={() => {
                      setFocusIndex(index);
                      setSelected({ key: word.verseKey, position: word.position });
                    }}
                    className={cn(
                      "mushaf-word",
                      inAyah && "is-reciting-ayah",
                      inAyah && reciting?.position === word.position && "is-reciting-word",
                      isSelected && "is-selected-word",
                    )}
                  >
                    {word.text}
                  </span>
                );
              })}
            </div>
          );
        })
      )}
      {/* In <body>: the page frame's transforms would break position: fixed, and the sheet is English UI. */}
      {selected &&
        createPortal(
          <WordSheet
            word={selected}
            layout={config.key}
            page={page}
            script={isIndopak ? "indopak" : "uthmani"}
            fontFamily={isIndopak ? INDOPAK_FAMILY : UTHMANI_FAMILY}
            surahName={`Surah ${chapterNames[Number(selected.key.split(":")[0])]?.simple ?? ""}`}
            onClose={closeSheet}
          />,
          document.body,
        )}
    </div>
  );
}
