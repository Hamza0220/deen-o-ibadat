"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRightIcon, BookOpenIcon, MagnifyingGlassIcon, SpinnerGapIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { adultKey, subscribeProfiles } from "@/lib/profiles";
import { DEFAULT_MUSHAF, getMushafConfig } from "@/lib/quran/mushaf-config";
import { loadOfflineQuranBundle, searchOfflineQuran } from "@/lib/quran/offline-client";
import { AyahTafsirPanel, CopyShareAyahButtons } from "./AyahTools";
import { LAST_READ_EVENT, LAST_READ_KEY } from "./ReaderControls";
import { SingleAyahAudioButton } from "./SingleAyahAudioButton";

type Hit = { key: string; ar: string; ur: string; en: string };
type Result = { query: string; total: number; hits: Hit[] };

const EXAMPLES = ["صبر", "رحمت", "patience", "forgive", "2:255"];

/** The layout the active profile last used, so results open in the mushaf they know. */
function readerLayout(): string {
  try {
    const last = JSON.parse(localStorage.getItem(adultKey(LAST_READ_KEY)) ?? "null") as { layout?: string } | null;
    return (last?.layout && getMushafConfig(last.layout)?.key) || DEFAULT_MUSHAF;
  } catch {
    return DEFAULT_MUSHAF;
  }
}

function subscribeLayout(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key.startsWith(LAST_READ_KEY)) onChange();
  };
  const offProfiles = subscribeProfiles(onChange);
  window.addEventListener(LAST_READ_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    offProfiles();
    window.removeEventListener(LAST_READ_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function SearchHitItem({ hit, layout }: { hit: Hit; layout: string }) {
  const [tafsirOpen, setTafsirOpen] = useState(false);
  const mushafHref = `/api/quran/goto?key=${encodeURIComponent(hit.key)}&layout=${encodeURIComponent(layout)}`;

  return (
    <li className="neu-raised p-5 sm:p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Ayah {hit.key}</p>
      <p lang="ar" dir="rtl" translate="no" className="quran-text mt-3 text-[1.55rem] leading-[2.2] text-text">
        {hit.ar}
      </p>
      <p data-tr-lang="ur" lang="ur" dir="rtl" className="urdu-text mt-3 text-lg">
        {hit.ur}
      </p>
      <p data-tr-lang="en" className="mt-3 leading-7 text-pretty">
        {hit.en}
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <SingleAyahAudioButton ayahKey={hit.key} />
          <button
            type="button"
            onClick={() => setTafsirOpen((v) => !v)}
            aria-expanded={tafsirOpen}
            className={cn(
              "neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold",
              tafsirOpen ? "text-accent" : "text-muted hover:text-text",
            )}
          >
            <BookOpenIcon size={15} weight={tafsirOpen ? "fill" : "regular"} aria-hidden />
            <span>Tafsir</span>
          </button>
          <CopyShareAyahButtons
            ayahKey={hit.key}
            surahName="Quran"
            arabic={hit.ar}
            en={hit.en}
            ur={hit.ur}
            sharePath={mushafHref}
          />
        </div>

        <Link
          href={mushafHref}
          prefetch={false}
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-accent underline-offset-4 hover:underline"
        >
          Open in the mushaf <ArrowRightIcon size={14} aria-hidden />
        </Link>
      </div>

      {tafsirOpen && <AyahTafsirPanel ayahKey={hit.key} />}
    </li>
  );
}

/**
 * Search the Quran in Urdu, Arabic or English, or open an ayah by reference.
 * Results show the Arabic with the Urdu (or English) translation and open
 * the mushaf page of the ayah.
 */
export function QuranSearch() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const layout = useSyncExternalStore(subscribeLayout, readerLayout, () => DEFAULT_MUSHAF);
  const request = useRef(0);
  // Results are only shown for a query of 2+ characters.
  const active = query.trim().length >= 2;

  // Search as the reader types (after a short pause).
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const id = ++request.current;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        if (!navigator.onLine) {
          const bundle = await loadOfflineQuranBundle();
          if (id !== request.current) return;
          setResult(searchOfflineQuran(bundle, q));
          setError(null);
          return;
        }
        const res = await fetch(`/api/quran/search?q=${encodeURIComponent(q)}`);
        const body = await res.json();
        if (id !== request.current) return; // a newer search started
        if (!res.ok) throw new Error(body?.error?.message ?? "Search failed.");
        setResult(body as Result);
        setError(null);
      } catch (e) {
        try {
          const bundle = await loadOfflineQuranBundle();
          if (id !== request.current) return;
          setResult(searchOfflineQuran(bundle, q));
          setError(null);
          return;
        } catch {
          if (id === request.current) setError(e instanceof Error ? e.message : "Search failed. Please try again.");
        }
      } finally {
        if (id === request.current) setLoading(false);
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [query]);

  return (
    <div>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="neu-raised p-4 sm:p-5">
        <label htmlFor="quran-search" className="sr-only">
          Search the Quran
        </label>
        <div className="neu-inset flex items-center gap-3 rounded-2xl px-4">
          {loading ? (
            <SpinnerGapIcon size={20} className="shrink-0 text-accent motion-safe:animate-spin" aria-hidden />
          ) : (
            <MagnifyingGlassIcon size={20} className="shrink-0 text-muted" aria-hidden />
          )}
          <input
            id="quran-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value.slice(0, 80))}
            placeholder="صبر، رحمت · patience · 2:255"
            autoComplete="off"
            enterKeyHint="search"
            className="min-h-14 w-full min-w-0 bg-transparent text-lg outline-none placeholder:text-muted"
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">Try:</span>
          {EXAMPLES.map((x) => (
            <button
              key={x}
              type="button"
              onClick={() => setQuery(x)}
              className="neu-raised-sm neu-press min-h-11 cursor-pointer rounded-full px-4 font-semibold"
              lang={/[؀-ۿ]/.test(x) ? "ur" : undefined}
            >
              {x}
            </button>
          ))}
        </div>
      </form>

      <div className="mt-6" aria-live="polite" aria-busy={loading}>
        {active && error && <p className="neu-inset p-5 text-sm text-muted">{error}</p>}
        {active && result && !error && (
          <p className="mb-4 text-sm text-muted">
            {result.total === 0
              ? `No ayah found for “${result.query}”. Try a shorter or different word.`
              : `${result.total.toLocaleString("en-US")} ayat found${result.total > result.hits.length ? `, showing the first ${result.hits.length}` : ""}.`}
          </p>
        )}
      </div>

      {active && result && result.hits.length > 0 && (
        <ol className="grid gap-4">
          {result.hits.map((hit) => (
            <SearchHitItem key={hit.key} hit={hit} layout={layout} />
          ))}
        </ol>
      )}
    </div>
  );
}
