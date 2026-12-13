import "server-only";
import { cacheLife } from "next/cache";
import { QF_CACHE_LIFE, quranGet, quranGetLarge } from "./api";
import { getBismillah } from "./mushaf";
import { getMushafConfig, type MushafKey } from "./mushaf-config";
import { getQulLayout, qulPageMappings } from "./qul-layout";
import { getChapters, getJuzs, type Chapter, type Juz } from "./structure";
import { TRANSLATIONS } from "./verses";

/**
 * Compact 5-part Offline Quran Pack so installed PWAs can read all 114 Surahs,
 * 30 Paras, and every Mushaf page (in IndoPak Nastaleeq or Uthmani script with
 * Urdu and English translations) without an internet connection.
 *
 * All text comes unaltered from Quran Foundation and expires strictly within
 * 7 days on both server (QF_CACHE_LIFE) and browser Cache Storage.
 * Split into 5 parts (<1.4 MB raw / <330 KB gzipped each) so each part fits
 * cleanly inside Next.js "use cache" and CDN response limits.
 */

export const OFFLINE_PACK_PARTS = ["meta", "indopak", "uthmani", "ur", "en"] as const;
export type OfflinePackPart = (typeof OFFLINE_PACK_PARTS)[number];

export type OfflineLayoutPaginationKey = "indopak-16" | "indopak-13" | "indopak-15" | "madani";

export type OfflineMetaPayload = {
  version: 1;
  totalVerses: number;
  chapters: Chapter[];
  juzs: Juz[];
  bismillah: { uthmani: string; indopak: string };
  /** For each pagination family, page p (1-based) is pages[family][p - 1] = [startVerseIdx, endVerseIdx]. */
  pages: Record<OfflineLayoutPaginationKey, [number, number][]>;
};

type ApiPage = { page_number: number; verse_mapping: Record<string, string> };

function cleanTranslation(html: string): string {
  return html
    .replace(/<sup[^>]*>.*?<\/sup>/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function buildCanonicalKeys(chapters: Chapter[]): string[] {
  const sorted = [...chapters].sort((a, b) => a.id - b.id);
  const keys: string[] = [];
  for (const ch of sorted) {
    for (let ayah = 1; ayah <= ch.versesCount; ayah++) {
      keys.push(`${ch.id}:${ayah}`);
    }
  }
  return keys;
}

async function fetchSortedLayoutPages(key: MushafKey): Promise<ApiPage[]> {
  const cfg = getMushafConfig(key)!;
  if (cfg.layoutSource === "qul") return qulPageMappings(getQulLayout(key)!);
  const data = await quranGet<{ pages: ApiPage[] }>("/pages", { mushaf: cfg.id });
  return [...data.pages].sort((a, b) => a.page_number - b.page_number);
}

function toIndexRanges(pages: ApiPage[], keyToIdx: Map<string, number>): [number, number][] {
  return pages.map((p) => {
    let min = Number.POSITIVE_INFINITY;
    let max = -1;
    for (const [surahStr, rangeStr] of Object.entries(p.verse_mapping)) {
      const surah = Number(surahStr);
      const [from, to = from] = rangeStr.split("-").map(Number);
      const startIdx = keyToIdx.get(`${surah}:${from}`);
      const endIdx = keyToIdx.get(`${surah}:${to}`);
      if (startIdx !== undefined && startIdx < min) min = startIdx;
      if (endIdx !== undefined && endIdx > max) max = endIdx;
    }
    if (!Number.isFinite(min) || max < 0) return [0, 0];
    return [min, max];
  });
}

export async function getOfflineMeta(): Promise<OfflineMetaPayload> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);

  const [chapters, juzs, bismillah, ip16, ip13, ip15, madani] = await Promise.all([
    getChapters(),
    getJuzs(),
    getBismillah(),
    fetchSortedLayoutPages("indopak-16"),
    fetchSortedLayoutPages("indopak-13"),
    fetchSortedLayoutPages("indopak-15"),
    fetchSortedLayoutPages("madani"),
  ]);

  const sortedChapters = [...chapters].sort((a, b) => a.id - b.id);
  const keys = buildCanonicalKeys(sortedChapters);
  const keyToIdx = new Map<string, number>(keys.map((k, idx) => [k, idx]));

  return {
    version: 1,
    totalVerses: keys.length,
    chapters: sortedChapters,
    juzs,
    bismillah,
    pages: {
      "indopak-16": toIndexRanges(ip16, keyToIdx),
      "indopak-13": toIndexRanges(ip13, keyToIdx),
      "indopak-15": toIndexRanges(ip15, keyToIdx),
      madani: toIndexRanges(madani, keyToIdx),
    },
  };
}

export async function getOfflineIndopak(): Promise<string[]> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);

  const [chapters, data] = await Promise.all([
    getChapters(),
    quranGetLarge<{ verses: { verse_key: string; text_indopak_nastaleeq: string }[] }>(
      "/quran/verses/indopak_nastaleeq",
    ),
  ]);
  const keys = buildCanonicalKeys(chapters);
  const byKey = new Map(data.verses.map((v) => [v.verse_key, v.text_indopak_nastaleeq]));
  return keys.map((k) => byKey.get(k) ?? "");
}

export async function getOfflineUthmani(): Promise<string[]> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);

  const [chapters, data] = await Promise.all([
    getChapters(),
    quranGetLarge<{ verses: { verse_key: string; text_uthmani: string }[] }>("/quran/verses/uthmani"),
  ]);
  const keys = buildCanonicalKeys(chapters);
  const byKey = new Map(data.verses.map((v) => [v.verse_key, v.text_uthmani]));
  return keys.map((k) => byKey.get(k) ?? "");
}

export async function getOfflineUrdu(): Promise<string[]> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);

  const [chapters, data] = await Promise.all([
    getChapters(),
    quranGetLarge<{ translations: { verse_key: string; text: string }[] }>(
      `/quran/translations/${TRANSLATIONS.ur.id}`,
      { fields: "verse_key" },
    ),
  ]);
  const keys = buildCanonicalKeys(chapters);
  const byKey = new Map(data.translations.map((t) => [t.verse_key, cleanTranslation(t.text)]));
  return keys.map((k) => byKey.get(k) ?? "");
}

export async function getOfflineEnglish(): Promise<string[]> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);

  const [chapters, data] = await Promise.all([
    getChapters(),
    quranGetLarge<{ translations: { verse_key: string; text: string }[] }>(
      `/quran/translations/${TRANSLATIONS.en.id}`,
      { fields: "verse_key" },
    ),
  ]);
  const keys = buildCanonicalKeys(chapters);
  const byKey = new Map(data.translations.map((t) => [t.verse_key, cleanTranslation(t.text)]));
  return keys.map((k) => byKey.get(k) ?? "");
}
