import { DEFAULT_MUSHAF, FONT_URLS, getMushafConfig, type MushafKey } from "./mushaf-config";
import type { OfflineLayoutPaginationKey, OfflineMetaPayload } from "./offline-pack";

/**
 * Browser loader and lookup helpers for the 5-part Offline Quran Pack.
 * Never stores Quran data in permanent localStorage/IndexedDB: all network
 * responses live exclusively in the Service Worker's timed Cache Storage
 * (dio-pages-v3), which enforces the strict 7-day Quran Foundation expiry.
 */

export const OFFLINE_QURAN_CACHE = "dio-pages-v3";
export const QURAN_PACK_EVENT = "dio-quran-pack-ready";

export const OFFLINE_PACK_URLS = [
  "/api/quran/offline-pack?part=meta",
  "/api/quran/offline-pack?part=indopak",
  "/api/quran/offline-pack?part=uthmani",
  "/api/quran/offline-pack?part=ur",
  "/api/quran/offline-pack?part=en",
] as const;

export type OfflineVerse = {
  index: number;
  key: string;
  surah: number;
  ayah: number;
  indopak: string;
  uthmani: string;
  ur: string;
  en: string;
};

export type OfflineQuranBundle = {
  meta: OfflineMetaPayload;
  keys: string[];
  keyToIndex: Map<string, number>;
  indopak: string[];
  uthmani: string[];
  ur: string[];
  en: string[];
};

let bundlePromise: Promise<OfflineQuranBundle> | null = null;
let loadedFontFamilies: Set<string> | null = null;

export function ensureOfflineMushafFonts(): void {
  if (typeof window === "undefined" || typeof FontFace === "undefined") return;
  if (!loadedFontFamilies) loadedFontFamilies = new Set();

  const pairs: [string, string][] = [
    ["dio-offline-indopak", FONT_URLS.indopak],
    ["dio-offline-uthmani", FONT_URLS.uthmani],
  ];

  for (const [family, url] of pairs) {
    if (loadedFontFamilies.has(family)) continue;
    loadedFontFamilies.add(family);
    const face = new FontFace(family, `url(${url})`);
    void face
      .load()
      .then((loaded) => {
        document.fonts.add(loaded);
      })
      .catch(() => {
        loadedFontFamilies?.delete(family);
      });
  }
}

export async function isOfflineQuranPackCached(): Promise<boolean> {
  if (typeof window === "undefined" || !("caches" in window)) return false;
  try {
    const cache = await caches.open(OFFLINE_QURAN_CACHE);
    const origin = window.location.origin;
    const checks = await Promise.all(
      OFFLINE_PACK_URLS.map(async (u) => {
        const full = `${origin}${u}`;
        return Boolean((await cache.match(full)) || (await cache.match(u)));
      }),
    );
    return checks.every(Boolean);
  } catch {
    return false;
  }
}

export async function loadOfflineQuranBundle(): Promise<OfflineQuranBundle> {
  if (!bundlePromise) {
    bundlePromise = (async () => {
      const [metaRes, ipRes, uthRes, urRes, enRes] = await Promise.all(
        OFFLINE_PACK_URLS.map((u) => fetch(u, { credentials: "same-origin" })),
      );
      if (!metaRes.ok || !ipRes.ok || !uthRes.ok || !urRes.ok || !enRes.ok) {
        throw new Error("offline_pack_unavailable");
      }
      const [meta, ip, uth, ur, en] = (await Promise.all([
        metaRes.json(),
        ipRes.json(),
        uthRes.json(),
        urRes.json(),
        enRes.json(),
      ])) as [
        OfflineMetaPayload,
        { items: string[] },
        { items: string[] },
        { items: string[] },
        { items: string[] },
      ];

      const keys: string[] = [];
      for (const ch of meta.chapters) {
        for (let ayah = 1; ayah <= ch.versesCount; ayah++) {
          keys.push(`${ch.id}:${ayah}`);
        }
      }
      const keyToIndex = new Map<string, number>(keys.map((k, idx) => [k, idx]));

      return {
        meta,
        keys,
        keyToIndex,
        indopak: ip.items,
        uthmani: uth.items,
        ur: ur.items,
        en: en.items,
      };
    })().catch((err: unknown) => {
      bundlePromise = null;
      throw err;
    });
  }
  return bundlePromise;
}

export async function downloadOfflineQuranPack(
  onProgress?: (completed: number, total: number) => void,
): Promise<void> {
  const total = OFFLINE_PACK_URLS.length + 2;
  let done = 0;
  const step = () => {
    done += 1;
    onProgress?.(done, total);
  };

  // Ask the Service Worker (if active) to record timed cache entries as well.
  if ("serviceWorker" in navigator) {
    void navigator.serviceWorker.ready
      .then((reg) => reg.active?.postMessage({ type: "DOWNLOAD_QURAN_PACK" }))
      .catch(() => undefined);
  }

  for (const url of OFFLINE_PACK_URLS) {
    const res = await fetch(url, { credentials: "same-origin" });
    if (!res.ok) throw new Error(`Failed to download ${url}`);
    await res.clone().arrayBuffer();
    step();
  }

  await Promise.allSettled([
    fetch(FONT_URLS.indopak, { mode: "cors" }),
    fetch(FONT_URLS.uthmani, { mode: "cors" }),
  ]);
  step();
  ensureOfflineMushafFonts();

  await Promise.allSettled([
    fetch("/quran/offline", { credentials: "same-origin", headers: { Accept: "text/html" } }),
    fetch("/asaan/quran/offline", { credentials: "same-origin", headers: { Accept: "text/html" } }),
  ]);
  step();

  window.dispatchEvent(new Event(QURAN_PACK_EVENT));
}

export function paginationForLayout(layout: string): OfflineLayoutPaginationKey {
  if (layout === "indopak-16" || layout === "indopak-13" || layout === "indopak-15") return layout;
  return "madani";
}

export function resolveLayoutKey(layout: string | null | undefined): MushafKey {
  return (layout && getMushafConfig(layout)?.key) || DEFAULT_MUSHAF;
}

export function isIndopakLayout(layout: MushafKey): boolean {
  return layout.startsWith("indopak");
}

export function getOfflineVerseAt(bundle: OfflineQuranBundle, index: number): OfflineVerse {
  const key = bundle.keys[index] ?? "1:1";
  const [surah, ayah] = key.split(":").map(Number);
  return {
    index,
    key,
    surah,
    ayah,
    indopak: bundle.indopak[index] ?? "",
    uthmani: bundle.uthmani[index] ?? "",
    ur: bundle.ur[index] ?? "",
    en: bundle.en[index] ?? "",
  };
}

export function findOfflinePageForVerse(
  bundle: OfflineQuranBundle,
  layout: MushafKey,
  verseKey: string,
): number {
  const idx = bundle.keyToIndex.get(verseKey);
  if (idx === undefined) return 1;
  const ranges = bundle.meta.pages[paginationForLayout(layout)];
  let lo = 0;
  let hi = ranges.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const [start, end] = ranges[mid];
    if (idx < start) hi = mid - 1;
    else if (idx > end) lo = mid + 1;
    else return mid + 1;
  }
  return 1;
}

export function findJuzForVerse(bundle: OfflineQuranBundle, surah: number, ayah: number): number | null {
  for (const j of bundle.meta.juzs) {
    const range = j.verseMapping[String(surah)];
    if (!range) continue;
    const [from, to = from] = range.split("-").map(Number);
    if (ayah >= from && ayah <= to) return j.number;
  }
  return null;
}

export function getOfflineMushafPage(bundle: OfflineQuranBundle, layout: MushafKey, rawPage: number) {
  const ranges = bundle.meta.pages[paginationForLayout(layout)];
  const totalPages = ranges.length;
  const page = Math.min(totalPages, Math.max(1, Math.floor(rawPage) || 1));
  const [start, end] = ranges[page - 1] ?? [0, 6];
  const verses: OfflineVerse[] = [];
  const chapterSet = new Set<number>();
  for (let i = start; i <= end; i++) {
    const v = getOfflineVerseAt(bundle, i);
    verses.push(v);
    chapterSet.add(v.surah);
  }
  const first = verses[0];
  const juzNumber = first ? findJuzForVerse(bundle, first.surah, first.ayah) : 1;
  return {
    layout,
    page,
    totalPages,
    juzNumber,
    chapterIds: Array.from(chapterSet),
    verses,
  };
}

export function getOfflineSurahVerses(bundle: OfflineQuranBundle, surahId: number): OfflineVerse[] {
  const ch = bundle.meta.chapters.find((c) => c.id === surahId) ?? bundle.meta.chapters[0];
  const start = bundle.keyToIndex.get(`${ch.id}:1`) ?? 0;
  const out: OfflineVerse[] = [];
  for (let i = 0; i < ch.versesCount; i++) {
    out.push(getOfflineVerseAt(bundle, start + i));
  }
  return out;
}

export function getOfflineJuzVerses(bundle: OfflineQuranBundle, juzNumber: number): OfflineVerse[] {
  const juz = bundle.meta.juzs.find((j) => j.number === juzNumber) ?? bundle.meta.juzs[0];
  const start = bundle.keyToIndex.get(juz.firstKey) ?? 0;
  const end = bundle.keyToIndex.get(juz.lastKey) ?? start;
  const out: OfflineVerse[] = [];
  for (let i = start; i <= end; i++) {
    out.push(getOfflineVerseAt(bundle, i));
  }
  return out;
}

function normalizeArabic(text: string): string {
  return text
    .normalize("NFC")
    .replace(/[ؐ-ًؚ-ٰٟۖ-ۭ࣓-ࣿـ۟-ۤ-﫿]/g, "")
    .replace(/[آأإٱ]/g, "ا")
    .replace(/[ىیے]/g, "ي")
    .replace(/ک/g, "ك")
    .replace(/[ہھة]/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeLatin(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const ARABIC_RE = /[؀-ۿ]/;

export function searchOfflineQuran(
  bundle: OfflineQuranBundle,
  rawQuery: string,
  limit = 40,
): { query: string; total: number; hits: { key: string; ar: string; ur: string; en: string }[] } {
  const trimmed = rawQuery.trim();
  const ref = /^(\d{1,3})\s*[:.]\s*(\d{1,3})$/.exec(trimmed);
  if (ref) {
    const key = `${Number(ref[1])}:${Number(ref[2])}`;
    const idx = bundle.keyToIndex.get(key);
    if (idx === undefined) return { query: trimmed, total: 0, hits: [] };
    return {
      query: trimmed,
      total: 1,
      hits: [{ key, ar: bundle.uthmani[idx] ?? "", ur: bundle.ur[idx] ?? "", en: bundle.en[idx] ?? "" }],
    };
  }

  const isAr = ARABIC_RE.test(trimmed);
  const words = (isAr ? normalizeArabic(trimmed) : normalizeLatin(trimmed)).split(" ").filter(Boolean);
  if (words.length === 0) return { query: trimmed, total: 0, hits: [] };

  const hits: { key: string; ar: string; ur: string; en: string }[] = [];
  let total = 0;

  for (let i = 0; i < bundle.keys.length; i++) {
    const ar = bundle.uthmani[i] ?? "";
    const ur = bundle.ur[i] ?? "";
    const en = bundle.en[i] ?? "";
    const matched = isAr
      ? (() => {
          const arN = ` ${normalizeArabic(ar)} `;
          if (words.every((w) => arN.includes(w))) return true;
          const urN = ` ${normalizeArabic(ur)} `;
          return words.every((w) => urN.includes(w));
        })()
      : (() => {
          const enN = ` ${normalizeLatin(en)} `;
          return words.every((w) => enN.includes(w));
        })();
    if (!matched) continue;
    total += 1;
    if (hits.length < limit) {
      hits.push({ key: bundle.keys[i], ar, ur, en });
    }
  }

  return { query: trimmed, total, hits };
}
