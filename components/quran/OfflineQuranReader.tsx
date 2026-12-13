"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BookOpenTextIcon,
  CaretLeftIcon,
  CaretRightIcon,
  CloudArrowDownIcon,
  ListIcon,
  WifiHighIcon,
  WifiSlashIcon,
} from "@phosphor-icons/react";
import { MarkNightDoneButton } from "@/components/tonight/TonightProgress";
import { cn } from "@/lib/cn";
import { adultKey } from "@/lib/profiles";
import { MUSHAFS, getMushafConfig, type MushafKey } from "@/lib/quran/mushaf-config";
import {
  downloadOfflineQuranPack,
  ensureOfflineMushafFonts,
  findOfflinePageForVerse,
  getOfflineJuzVerses,
  getOfflineMushafPage,
  isIndopakLayout,
  loadOfflineQuranBundle,
  paginationForLayout,
  resolveLayoutKey,
  type OfflineQuranBundle,
  type OfflineVerse,
} from "@/lib/quran/offline-client";
import { CopyShareAyahButtons } from "./AyahTools";
import { AyahBookmarkButton, BookmarkButton } from "./Bookmarks";
import { LAST_READ_EVENT, LAST_READ_KEY } from "./ReaderControls";

type ViewState =
  | { kind: "mushaf"; layout: MushafKey; page: number; highlightKey?: string }
  | { kind: "index"; layout: MushafKey; byPara: boolean }
  | { kind: "juz"; night: number };

const urduDigits = (n: number) => String(n).replace(/[0-9]/g, (d) => String.fromCharCode(0x06f0 + Number(d)));
const arabicDigits = (n: number) => String(n).replace(/[0-9]/g, (d) => String.fromCharCode(0x0660 + Number(d)));

function subscribeOnline(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

function readLastReadFallback(): { layout: MushafKey; page: number } {
  try {
    const raw = window.localStorage.getItem(adultKey(LAST_READ_KEY));
    if (raw) {
      const parsed = JSON.parse(raw) as { layout?: string; page?: number };
      const layout = resolveLayoutKey(parsed.layout);
      const page = Number.isInteger(parsed.page) && (parsed.page ?? 0) >= 1 ? Number(parsed.page) : 1;
      return { layout, page };
    }
  } catch {
    // Ignore storage errors.
  }
  return { layout: "indopak-16", page: 1 };
}

function deriveInitialView(bundle: OfflineQuranBundle): ViewState {
  if (typeof window === "undefined") return { kind: "mushaf", layout: "indopak-16", page: 1 };

  const outerParams = new URLSearchParams(window.location.search);
  const rawTarget = outerParams.get("target") ?? "";

  if (rawTarget) {
    try {
      const parsed = new URL(rawTarget, window.location.origin);
      const path = parsed.pathname;

      // 1. /api/quran/goto?key=18:1&layout=indopak-16 or surah=18&ayah=1
      if (path === "/api/quran/goto") {
        const layout = resolveLayoutKey(parsed.searchParams.get("layout") ?? readLastReadFallback().layout);
        const directKey = parsed.searchParams.get("key");
        const surah = Number(parsed.searchParams.get("surah") ?? "1");
        const ayah = Number(parsed.searchParams.get("ayah") ?? "1");
        const key = directKey && /^\d{1,3}:\d{1,3}$/.test(directKey) ? directKey : `${surah}:${ayah}`;
        const page = findOfflinePageForVerse(bundle, layout, key);
        return { kind: "mushaf", layout, page, highlightKey: key };
      }

      // 2. /tonight/[night]
      const tonightMatch = /^\/tonight\/(\d{1,2})\/?$/.exec(path);
      if (tonightMatch) {
        const night = Math.min(30, Math.max(1, Number(tonightMatch[1])));
        return { kind: "juz", night };
      }

      // 3. /quran/[layout]/[page]
      const pageMatch = /^\/quran\/([^/]+)\/(\d+)\/?$/.exec(path);
      if (pageMatch) {
        const layout = resolveLayoutKey(pageMatch[1]);
        const page = Number(pageMatch[2]) || 1;
        const hashMatch = /^#ayah-(\d+)-(\d+)$/.exec(parsed.hash || window.location.hash);
        const highlightKey = hashMatch ? `${hashMatch[1]}:${hashMatch[2]}` : undefined;
        return { kind: "mushaf", layout, page, highlightKey };
      }

      // 4. /quran/[layout]
      const indexMatch = /^\/quran\/([^/]+)\/?$/.exec(path);
      if (indexMatch && indexMatch[1] !== "offline") {
        const layout = resolveLayoutKey(indexMatch[1]);
        return { kind: "index", layout, byPara: parsed.searchParams.get("by") === "para" };
      }
    } catch {
      // Fall back below.
    }
  }

  const last = readLastReadFallback();
  return { kind: "mushaf", layout: last.layout, page: last.page };
}

/**
 * Full offline Quran reader for all 114 Surahs, 30 Paras, and every Mushaf
 * layout page. Uses unaltered Quran Foundation text cached on this device (up
 * to 7 days), with bookmarks, Urdu/English translations, and page tracking.
 */
export function OfflineQuranReader() {
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "ready"; bundle: OfflineQuranBundle }
    | { status: "error" }
  >({ status: "loading" });
  const [manualView, setManualView] = useState<ViewState | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [progressText, setProgressText] = useState("");

  useEffect(() => {
    ensureOfflineMushafFonts();
    let active = true;
    loadOfflineQuranBundle()
      .then((bundle) => {
        if (active) setState({ status: "ready", bundle });
      })
      .catch(() => {
        if (active) setState({ status: "error" });
      });
    return () => {
      active = false;
    };
  }, []);

  const bundle = state.status === "ready" ? state.bundle : null;
  const view: ViewState = useMemo(
    () => manualView ?? (bundle ? deriveInitialView(bundle) : { kind: "mushaf", layout: "indopak-16", page: 1 }),
    [manualView, bundle],
  );

  // Persist last read page per active profile while flipping Mushaf pages offline.
  useEffect(() => {
    if (!bundle || view.kind !== "mushaf") return;
    try {
      window.localStorage.setItem(
        adultKey(LAST_READ_KEY),
        JSON.stringify({ layout: view.layout, page: view.page, at: Date.now() }),
      );
      window.dispatchEvent(new Event(LAST_READ_EVENT));
    } catch {
      // Ignore storage errors.
    }
  }, [bundle, view]);

  // Keyboard navigation in Mushaf mode (Right-to-Left book: ArrowLeft = next page, ArrowRight = previous page).
  useEffect(() => {
    if (!bundle || view.kind !== "mushaf") return;
    const totalPages = bundle.meta.pages[paginationForLayout(view.layout)].length;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (event.key === "ArrowLeft" && view.page < totalPages) {
        setManualView({ kind: "mushaf", layout: view.layout, page: view.page + 1 });
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (event.key === "ArrowRight" && view.page > 1) {
        setManualView({ kind: "mushaf", layout: view.layout, page: view.page - 1 });
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [bundle, view]);

  async function retryOrDownload() {
    setDownloading(true);
    setProgressText("Starting download…");
    try {
      await downloadOfflineQuranPack((done, total) => {
        setProgressText(`Downloading offline Quran (${done}/${total})…`);
      });
      const loaded = await loadOfflineQuranBundle();
      setState({ status: "ready", bundle: loaded });
    } catch {
      setState({ status: "error" });
    } finally {
      setDownloading(false);
      setProgressText("");
    }
  }

  if (state.status === "loading") {
    return (
      <div className="mx-auto max-w-4xl space-y-4" aria-busy="true" aria-label="Loading offline Quran">
        <div className="neu-inset h-12 w-56 motion-safe:animate-pulse" />
        <div className="neu-raised h-[65vh] motion-safe:animate-pulse" />
      </div>
    );
  }

  if (state.status === "error" || !bundle) {
    return (
      <div className="neu-raised mx-auto max-w-xl p-6 text-center sm:p-8">
        <WifiSlashIcon size={36} weight="duotone" className="mx-auto text-accent" aria-hidden />
        <h1 className="font-display-tight mt-3 text-2xl font-semibold">Offline Quran is not saved yet</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Connect to the internet once for a few seconds to save all 114 Surahs and 30 Paras on this device. After
          that, you can read the entire Quran offline anytime.
        </p>
        <p lang="ur" dir="rtl" className="urdu-text mt-2 text-base text-muted">
          مکمل قرآن آف لائن پڑھنے کے لیے ایک بار انٹرنیٹ سے منسلک ہو کر ڈاؤن لوڈ کر لیں۔
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            disabled={downloading}
            onClick={() => void retryOrDownload()}
            className="metal-gold inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-5 text-sm font-semibold disabled:opacity-60"
          >
            <CloudArrowDownIcon size={18} weight="bold" aria-hidden />
            {downloading ? progressText || "Downloading…" : "Download offline Quran now"}
          </button>
          <Link
            href="/quran"
            className="neu-raised-sm neu-press inline-flex min-h-11 items-center rounded-full px-5 text-sm font-semibold"
          >
            Back to Quran
          </Link>
        </div>
      </div>
    );
  }

  const chapterMap = new Map(bundle.meta.chapters.map((c) => [c.id, c]));

  /* --------------------------- Mode 1: Surah / Para Index --------------------------- */
  if (view.kind === "index") {
    const cfg = getMushafConfig(view.layout)!;
    const ranges = bundle.meta.pages[paginationForLayout(cfg.key)];

    return (
      <div>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
              {cfg.name} · {ranges.length} pages · Offline ready
            </p>
            <h1 className="font-display-tight mt-1 text-3xl font-semibold sm:text-4xl">
              {view.byPara ? "Choose a para" : "Choose a surah"}
            </h1>
          </div>
          <Link
            href="/quran"
            className="neu-raised-sm neu-press inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold"
          >
            <ArrowLeftIcon size={16} weight="bold" aria-hidden />
            All layouts
          </Link>
        </div>

        <div className="neu-inset mb-6 inline-flex gap-1 rounded-full p-1">
          <button
            type="button"
            onClick={() => setManualView({ kind: "index", layout: cfg.key, byPara: false })}
            className={cn(
              "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-5 text-sm font-semibold",
              !view.byPara ? "neu-raised-sm text-accent" : "text-muted hover:text-text",
            )}
          >
            Surahs <span lang="ur" className="urdu-text text-xs">سورتیں</span>
          </button>
          <button
            type="button"
            onClick={() => setManualView({ kind: "index", layout: cfg.key, byPara: true })}
            className={cn(
              "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-5 text-sm font-semibold",
              view.byPara ? "neu-raised-sm text-accent" : "text-muted hover:text-text",
            )}
          >
            Paras (Juz) <span lang="ur" className="urdu-text text-xs">پارے</span>
          </button>
        </div>

        {view.byPara ? (
          <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {bundle.meta.juzs.map((j) => {
              const startPage = findOfflinePageForVerse(bundle, cfg.key, j.firstKey);
              return (
                <li key={j.number}>
                  <button
                    type="button"
                    onClick={() => {
                      setManualView({ kind: "mushaf", layout: cfg.key, page: startPage, highlightKey: j.firstKey });
                      window.scrollTo({ top: 0 });
                    }}
                    className="neu-raised-sm neu-press flex w-full cursor-pointer items-center gap-4 px-4 py-3.5 text-left"
                  >
                    <span className="neu-inset grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-semibold text-accent">
                      {j.number}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">Para {j.number}</span>
                      <span className="block truncate text-xs text-muted">
                        {j.firstKey} – {j.lastKey} · page {startPage}
                      </span>
                    </span>
                    <span lang="ur" dir="rtl" className="urdu-text text-base leading-none text-text">
                      {`پارہ ${urduDigits(j.number)}`}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        ) : (
          <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {bundle.meta.chapters.map((c) => {
              const startPage = findOfflinePageForVerse(bundle, cfg.key, `${c.id}:1`);
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setManualView({ kind: "mushaf", layout: cfg.key, page: startPage });
                      window.scrollTo({ top: 0 });
                    }}
                    className="neu-raised-sm neu-press flex w-full cursor-pointer items-center gap-4 px-4 py-3.5 text-left"
                  >
                    <span className="neu-inset grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-semibold text-accent">
                      {c.id}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{c.nameSimple}</span>
                      <span className="block truncate text-xs text-muted">
                        {c.versesCount} ayat · page {startPage}
                      </span>
                    </span>
                    <span lang="ar" dir="rtl" translate="no" className="quran-text text-base leading-none text-text">
                      {c.nameArabic}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    );
  }

  /* --------------------------- Mode 2: Tonight Juz Reader --------------------------- */
  if (view.kind === "juz") {
    const verses = getOfflineJuzVerses(bundle, view.night);
    return (
      <div className="space-y-6">
        <header className="neu-raised flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
              Tonight · Juz {view.night} · Offline reading
            </p>
            <h1 className="font-display-tight mt-1 text-3xl font-semibold">
              Night {view.night} — Juz {view.night}
            </h1>
            <p className="mt-1 text-sm text-muted">
              {verses[0]?.key} – {verses[verses.length - 1]?.key} ({verses.length} ayat)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <MarkNightDoneButton night={view.night} />
            {online && (
              <Link
                href={`/tonight/${view.night}`}
                className="neu-raised-sm neu-press inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-accent"
              >
                <WifiHighIcon size={15} aria-hidden />
                Online view with audio
              </Link>
            )}
          </div>
        </header>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={view.night <= 1}
            onClick={() => {
              setManualView({ kind: "juz", night: view.night - 1 });
              window.scrollTo({ top: 0 });
            }}
            className="neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-4 text-sm font-semibold disabled:opacity-40"
          >
            <ArrowLeftIcon size={15} aria-hidden /> Previous Juz
          </button>
          <button
            type="button"
            disabled={view.night >= 30}
            onClick={() => {
              setManualView({ kind: "juz", night: view.night + 1 });
              window.scrollTo({ top: 0 });
            }}
            className="neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-4 text-sm font-semibold disabled:opacity-40"
          >
            Next Juz <ArrowRightIcon size={15} aria-hidden />
          </button>
        </div>

        <ol className="grid gap-4">
          {verses.map((v) => {
            const ch = chapterMap.get(v.surah);
            return (
              <li key={v.key} className="neu-raised p-5 sm:p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
                  {ch?.nameSimple ?? `Surah ${v.surah}`} · {v.key}
                </p>
                <p
                  lang="ar"
                  dir="rtl"
                  translate="no"
                  style={{ fontFamily: "dio-offline-indopak, var(--font-quran)" }}
                  className="mt-3 text-[1.75rem] leading-[2.3] text-text"
                >
                  {v.indopak || v.uthmani}
                </p>
                <p data-tr-lang="ur" lang="ur" dir="rtl" className="urdu-text mt-3 text-lg">
                  {v.ur}
                </p>
                <p data-tr-lang="en" className="mt-3 leading-7 text-pretty">
                  {v.en}
                </p>
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  /* --------------------------- Mode 3: Full Mushaf Page Reader --------------------------- */
  const cfg = getMushafConfig(view.layout)!;
  const pageData = getOfflineMushafPage(bundle, cfg.key, view.page);
  const useIndopak = isIndopakLayout(cfg.key);
  const fontFamily = useIndopak
    ? "dio-offline-indopak, var(--font-quran)"
    : "dio-offline-uthmani, var(--font-quran)";
  const surahsHere = pageData.chapterIds
    .map((id) => chapterMap.get(id)?.nameSimple)
    .filter(Boolean)
    .join(" · ");

  // Group contiguous verses on this page by surah so surah headings + bismillah appear in exact order.
  const sections: { surahId: number; startsAtOne: boolean; verses: OfflineVerse[] }[] = [];
  for (const v of pageData.verses) {
    const prev = sections[sections.length - 1];
    if (!prev || prev.surahId !== v.surah) {
      sections.push({ surahId: v.surah, startsAtOne: v.ayah === 1, verses: [v] });
    } else {
      prev.verses.push(v);
    }
  }

  return (
    <div className="mx-auto max-w-[38rem] xl:grid xl:max-w-[84rem] xl:grid-cols-[minmax(0,38rem)_minmax(20rem,1fr)] xl:items-start xl:gap-8">
      <div className="min-w-0">
        <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setManualView({ kind: "index", layout: cfg.key, byPara: false })}
            className="neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-2 px-3.5 text-sm font-semibold"
          >
            <ListIcon size={18} weight="bold" aria-hidden />
            Surahs &amp; Paras
          </button>

          <div className="flex min-w-0 items-center gap-3">
            <div className="min-w-0 text-right">
              <h1 className="truncate font-semibold">{surahsHere}</h1>
              <p className="truncate text-xs text-muted">
                {pageData.juzNumber ? `Juz ${pageData.juzNumber} · ` : ""}Page {pageData.page} of{" "}
                {pageData.totalPages} · {cfg.name}
              </p>
            </div>
            <BookmarkButton layout={cfg.key} page={pageData.page} label={surahsHere} />
          </div>
        </header>

        {/* Quick layout + page jumper bar */}
        <div className="neu-raised mb-4 flex flex-wrap items-center justify-between gap-2 p-2.5 text-xs">
          <label className="flex items-center gap-2 font-semibold text-muted">
            <span>Mushaf</span>
            <select
              value={cfg.key}
              onChange={(e) => {
                const nextLayout = resolveLayoutKey(e.target.value);
                const firstVerse = pageData.verses[0]?.key ?? "1:1";
                const mappedPage = findOfflinePageForVerse(bundle, nextLayout, firstVerse);
                setManualView({ kind: "mushaf", layout: nextLayout, page: mappedPage });
              }}
              className="neu-inset min-h-9 cursor-pointer rounded-xl bg-transparent px-2.5 text-xs font-semibold text-text outline-none"
            >
              {MUSHAFS.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 font-semibold text-muted">
            <span>Page</span>
            <select
              value={pageData.page}
              onChange={(e) => {
                setManualView({ kind: "mushaf", layout: cfg.key, page: Number(e.target.value) });
                window.scrollTo({ top: 0 });
              }}
              className="neu-inset min-h-9 cursor-pointer rounded-xl bg-transparent px-2.5 text-xs font-semibold text-text outline-none"
            >
              {Array.from({ length: pageData.totalPages }, (_, i) => i + 1).map((p) => (
                <option key={p} value={p}>
                  {p} / {pageData.totalPages}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Mushaf Calligraphy Sheet */}
        <article
          aria-label={`Page ${pageData.page}`}
          className="mushaf-frame neu-raised grain bg-raised px-4 py-5 sm:px-7 sm:py-8"
        >
          <div className="relative z-[2] space-y-6">
            {sections.map((sec) => {
              const ch = chapterMap.get(sec.surahId);
              return (
                <div key={sec.surahId} className="space-y-4">
                  {sec.startsAtOne && ch && (
                    <div className="space-y-3 text-center">
                      <div className="neu-inset mx-auto flex max-w-md items-center justify-between rounded-2xl border border-accent/30 px-4 py-2.5">
                        <span className="text-xs font-semibold text-muted">{ch.nameSimple}</span>
                        <span lang="ar" dir="rtl" translate="no" className="quran-text text-xl text-accent">
                          سُورَةُ {ch.nameArabic}
                        </span>
                        <span className="text-xs text-muted">{ch.versesCount} ayat</span>
                      </div>
                      {ch.bismillahPre && (
                        <p
                          lang="ar"
                          dir="rtl"
                          translate="no"
                          style={{ fontFamily }}
                          className="py-1 text-center text-[1.65rem] leading-[2.2] text-text sm:text-[1.9rem]"
                        >
                          {useIndopak ? bundle.meta.bismillah.indopak : bundle.meta.bismillah.uthmani}
                        </p>
                      )}
                    </div>
                  )}

                  <p
                    lang="ar"
                    dir="rtl"
                    translate="no"
                    style={{ fontFamily }}
                    className={cn(
                      "text-justify text-[1.7rem] leading-[2.45] text-text sm:text-[1.95rem] sm:leading-[2.55]",
                      pageData.page <= 2 && "text-center",
                    )}
                  >
                    {sec.verses.map((v) => {
                      const text = useIndopak ? v.indopak || v.uthmani : v.uthmani;
                      const highlighted = view.highlightKey === v.key;
                      return (
                        <span
                          key={v.key}
                          id={`ayah-${v.surah}-${v.ayah}`}
                          className={cn(
                            "rounded px-1 transition-colors",
                            highlighted && "bg-accent/20 ring-1 ring-accent/50",
                          )}
                        >
                          {text}
                          {!useIndopak && (
                            <span className="mx-1.5 inline-block text-[1.2rem] text-accent">
                              ﴿{arabicDigits(v.ayah)}﴾
                            </span>
                          )}{" "}
                        </span>
                      );
                    })}
                  </p>
                </div>
              );
            })}
          </div>
        </article>

        {/* Right-to-Left Mushaf Page Turn Bar (Next page is on the left, Previous page is on the right) */}
        <nav aria-label="Page navigation" className="mt-4 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={pageData.page >= pageData.totalPages}
            onClick={() => {
              setManualView({ kind: "mushaf", layout: cfg.key, page: pageData.page + 1 });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="neu-raised-sm neu-press inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full px-5 text-sm font-semibold disabled:opacity-40"
          >
            <CaretLeftIcon size={18} weight="bold" aria-hidden />
            Next page ({Math.min(pageData.totalPages, pageData.page + 1)})
          </button>

          <span className="text-xs font-semibold text-muted tabular-nums">
            {pageData.page} / {pageData.totalPages}
          </span>

          <button
            type="button"
            disabled={pageData.page <= 1}
            onClick={() => {
              setManualView({ kind: "mushaf", layout: cfg.key, page: pageData.page - 1 });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="neu-raised-sm neu-press inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full px-5 text-sm font-semibold disabled:opacity-40"
          >
            Prev page ({Math.max(1, pageData.page - 1)})
            <CaretRightIcon size={18} weight="bold" aria-hidden />
          </button>
        </nav>
      </div>

      {/* Translations & Offline Status Column */}
      <aside
        aria-label="Translations and tools"
        className="mt-6 min-w-0 space-y-4 xl:sticky xl:top-2 xl:mt-0 xl:max-h-[calc(100svh-1rem)] xl:overflow-y-auto xl:overscroll-contain xl:p-2"
      >
        <div className="neu-raised p-4 text-xs leading-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 font-semibold text-accent">
              <BookOpenTextIcon size={16} weight="duotone" aria-hidden />
              <span>Offline Quran Reader</span>
            </p>
            {online && (
              <Link
                href={`/quran/${cfg.key}/${pageData.page}`}
                className="neu-raised-sm neu-press inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-accent"
              >
                <WifiHighIcon size={14} aria-hidden />
                Open print &amp; audio view
              </Link>
            )}
          </div>
          <p className="mt-1.5 text-muted">
            <span data-tr-lang="en">
              All 114 Surahs, 30 Paras, translations and bookmarks work offline. Recitation audio plays when connected
              to the internet.
            </span>
            <span data-tr-lang="ur" lang="ur" dir="rtl" className="urdu-text block text-sm">
              تمام ۱۱۴ سورتیں، ۳۰ پارے، ترجمہ اور بُک مارکس آف لائن کام کرتے ہیں۔ تلاوت کی آڈیو انٹرنیٹ ہونے پر چلتی ہے۔
            </span>
          </p>
        </div>

        <ol className="grid gap-3">
          {pageData.verses.map((v) => {
            const surahName = chapterMap.get(v.surah)?.nameSimple ?? `Surah ${v.surah}`;
            return (
              <li key={v.key} className="neu-raised p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-accent">
                    {surahName} · {v.key}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <AyahBookmarkButton
                      layout={cfg.key}
                      page={pageData.page}
                      ayahKey={v.key}
                      surahName={surahName}
                    />
                    <CopyShareAyahButtons
                      ayahKey={v.key}
                      surahName={surahName}
                      arabic={v.uthmani}
                      en={v.en}
                      ur={v.ur}
                      sharePath={`/quran/${cfg.key}/${pageData.page}#ayah-${v.surah}-${v.ayah}`}
                    />
                  </div>
                </div>

                <p data-tr-lang="ur" lang="ur" dir="rtl" className="urdu-text mt-3 text-lg text-text">
                  {v.ur}
                </p>
                <p data-tr-lang="en" className="mt-2 text-sm leading-6 text-pretty text-text">
                  {v.en}
                </p>
              </li>
            );
          })}
        </ol>

        <p className="text-center text-xs text-muted">
          Quran text and translations (Saheeh International &amp; Fatah Muhammad Jalandhari) from Quran Foundation,
          shown unaltered. Cached on device for up to 7 days.
        </p>
      </aside>
    </div>
  );
}
