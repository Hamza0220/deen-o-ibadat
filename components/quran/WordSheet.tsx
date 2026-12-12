"use client";

import { useEffect, useState } from "react";
import { BookOpenTextIcon, FlagIcon, PlayIcon, XIcon } from "@phosphor-icons/react";
import type { WordMeaning } from "@/lib/quran/words";
import { requestReciteFrom } from "@/components/tonight/audio";
import { cn } from "@/lib/cn";
import { AyahReportPanel, AyahTafsirPanel } from "./AyahTools";
import { AyahBookmarkButton } from "./Bookmarks";

/**
 * The meaning of one tapped word: Urdu and English word-by-word translation
 * and transliteration from Quran Foundation, shown unaltered.
 * Not a modal: the reader can keep tapping other words while it is open.
 */

/** One request per ayah, shared by every word of that ayah. */
const cache = new Map<string, Promise<WordMeaning[]>>();

function loadWords(key: string): Promise<WordMeaning[]> {
  let request = cache.get(key);
  if (!request) {
    request = fetch(`/api/quran/words?key=${encodeURIComponent(key)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        return ((await res.json()) as { words: WordMeaning[] }).words;
      })
      .catch((error: unknown) => {
        cache.delete(key); // let the reader try again
        throw error;
      });
    cache.set(key, request);
  }
  return request;
}

export type SelectedWord = { key: string; position: number };

export function WordSheet({
  word,
  layout,
  page,
  script,
  fontFamily,
  surahName,
  onClose,
}: {
  word: SelectedWord;
  layout: string;
  page: number;
  script: "indopak" | "uthmani";
  fontFamily: string;
  surahName: string;
  onClose: () => void;
}) {
  const id = `${word.key}#${word.position}`;
  const [result, setResult] = useState<{ id: string; meaning?: WordMeaning; error?: boolean } | null>(null);
  const [openPanel, setOpenPanel] = useState<{ key: string; panel: "tafsir" | "report" } | null>(null);
  const current = result?.id === id ? result : null;
  const activePanel = openPanel?.key === word.key ? openPanel.panel : null;

  useEffect(() => {
    let cancelled = false;
    loadWords(word.key)
      .then((words) => {
        if (!cancelled) setResult({ id, meaning: words.find((w) => w.position === word.position) });
      })
      .catch(() => !cancelled && setResult({ id, error: true }));
    return () => {
      cancelled = true;
    };
  }, [id, word.key, word.position]);

  // Escape closes the sheet.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const ayah = word.key.split(":")[1];
  const meaning = current?.meaning;

  function togglePanel(panel: "tafsir" | "report") {
    setOpenPanel((prev) => (prev?.key === word.key && prev.panel === panel ? null : { key: word.key, panel }));
  }

  return (
    <section
      aria-label="Word meaning"
      aria-live="polite"
      className="glass fixed inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 mx-auto max-h-[80svh] max-w-md overflow-y-auto overscroll-contain rounded-[1.5rem] p-4 shadow-xl lg:bottom-6"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
          {surahName} · Ayah {ayah} · Word {word.position}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close word meaning"
          className="neu-raised-sm neu-press -mr-1 -mt-1 grid h-10 w-10 shrink-0 cursor-pointer place-items-center"
        >
          <XIcon size={16} weight="bold" aria-hidden />
        </button>
      </div>

      {!current && (
        <div className="mt-2 space-y-2" aria-label="Loading meaning">
          <div className="neu-inset mx-auto h-12 w-28 motion-safe:animate-pulse" />
          <div className="neu-inset h-5 w-3/4 motion-safe:animate-pulse" />
          <div className="neu-inset h-5 w-1/2 motion-safe:animate-pulse" />
        </div>
      )}

      {current?.error && (
        <p className="mt-2 text-sm text-muted">The meaning could not be loaded. Please check your connection and try again.</p>
      )}

      {current && !current.error && !meaning && (
        <p className="mt-2 text-sm text-muted">No meaning is available for this word.</p>
      )}

      {meaning && (
        <div className="mt-1">
          <p
            lang="ar"
            dir="rtl"
            translate="no"
            className="text-center text-[2rem] leading-[1.8]"
            style={{ fontFamily }}
          >
            {script === "indopak" ? meaning.indopak : meaning.uthmani}
          </p>
          {meaning.transliteration && (
            <p className="text-center text-sm italic text-muted" translate="no">
              {meaning.transliteration}
            </p>
          )}
          <dl className="mt-2 grid grid-cols-2 gap-2">
            {meaning.ur && (
              <div className="neu-inset px-3.5 py-2">
                <dt className="text-xs font-semibold text-muted">Urdu</dt>
                <dd lang="ur" className="urdu-text">
                  {meaning.ur}
                </dd>
              </div>
            )}
            {meaning.en && (
              <div className="neu-inset px-3.5 py-2">
                <dt className="text-xs font-semibold text-muted">English</dt>
                <dd className="text-base">{meaning.en}</dd>
              </div>
            )}
          </dl>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => requestReciteFrom(word.key)}
          className="neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-1.5 px-3.5 text-xs font-semibold"
        >
          <PlayIcon size={14} weight="fill" aria-hidden />
          Listen to ayah
        </button>

        <button
          type="button"
          onClick={() => togglePanel("tafsir")}
          aria-expanded={activePanel === "tafsir"}
          aria-label={`Tafsir for ayah ${word.key}`}
          className={cn(
            "neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold",
            activePanel === "tafsir" ? "text-accent" : "text-muted hover:text-text",
          )}
        >
          <BookOpenTextIcon size={15} weight={activePanel === "tafsir" ? "fill" : "regular"} aria-hidden />
          <span>Tafsir</span>
        </button>

        <AyahBookmarkButton layout={layout} page={page} ayahKey={word.key} surahName={surahName} compact />

        <button
          type="button"
          onClick={() => togglePanel("report")}
          aria-expanded={activePanel === "report"}
          aria-label={`Report an issue with ayah ${word.key}`}
          title="Report an issue"
          className={cn(
            "neu-raised-sm neu-press grid h-11 w-11 cursor-pointer place-items-center rounded-full",
            activePanel === "report" ? "text-accent" : "text-muted hover:text-text",
          )}
        >
          <FlagIcon size={16} weight={activePanel === "report" ? "fill" : "regular"} aria-hidden />
        </button>
      </div>

      {activePanel === "tafsir" && <AyahTafsirPanel ayahKey={word.key} compact />}
      {activePanel === "report" && <AyahReportPanel ayahKey={word.key} onClose={() => setOpenPanel(null)} />}

      <p className="mt-2 text-xs text-muted">Word-by-word meanings: Quran Foundation</p>
    </section>
  );
}
