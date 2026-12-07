"use client";

import { useEffect, useState } from "react";
import type { MushafRow } from "@/lib/quran/mushaf";
import { FONT_URLS, type MushafConfig } from "@/lib/quran/mushaf-config";
import { cn } from "@/lib/cn";

/**
 * Renders one mushaf page line by line.
 * Quran fonts come from the Quran Foundation CDN. Text is shown only after its
 * font has loaded: QCF glyph codes and IndoPak waqf marks are wrong in any
 * other font (Quran Foundation font-rendering docs).
 */

const UTHMANI_FAMILY = "DIO Uthmanic Hafs";
const INDOPAK_FAMILY = "DIO IndoPak Nastaleeq";
const loaded = new Map<string, Promise<unknown>>();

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
      lang="ar"
      dir="rtl"
      translate="no"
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
              className={cn("mushaf-line", centered && "justify-center gap-[0.3em]")}
              style={{ fontFamily: main }}
            >
              {row.words.map((word, i) => (
                <span
                  key={i}
                  data-verse={word.verseKey}
                  className={word.type === "end" ? "mushaf-end" : undefined}
                  style={word.type === "end" && isQcf ? { fontFamily: UTHMANI_FAMILY } : undefined}
                >
                  {word.text}
                </span>
              ))}
            </div>
          );
        })
      )}
    </div>
  );
}
