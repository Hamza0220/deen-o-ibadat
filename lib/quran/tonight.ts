import "server-only";
import { cacheLife } from "next/cache";
import { cached } from "@/lib/cache/redis";
import { QF_CACHE_LIFE, quranGet } from "./api";
import { TRANSLATIONS } from "./verses";
import { withClips, type Clip } from "./surah-audio";

/**
 * Data for the Tonight page: one night of Taraweeh = one juz (the most common
 * pace). Everything comes from the Quran Foundation API and is shown
 * unaltered, with its source. Nothing here is written or summarised by AI.
 */

/** Reciter for tonight's audio (Quran Foundation recitation id 7). */
export const RECITER = { id: 7, name: "Mishary Rashid al-Afasy" } as const;

/** Tafsir shown under the opening ayat, in the reader's language. */
export const TAFSIRS = {
  en: { id: 169, name: "Tafsir Ibn Kathir (Abridged)" },
  ur: { id: 160, name: "Tafsir Ibn Kathir (Urdu)" },
} as const;

/** Audio files are relative paths on this CDN (it allows cross-origin playback). */
const AUDIO_BASE = "https://verses.quran.com/";

/** Full URL of a recitation file: absolute URLs are kept, relative ones live on the audio CDN. */
export function audioUrl(url: string): string {
  if (/^https?:\/\//.test(url)) return url;
  if (url.startsWith("//")) return `https:${url}`;
  return AUDIO_BASE + url;
}

export type TonightVerse = {
  key: string;
  arabic: string;
  en: string;
  ur: string;
  /** True for the ayah where a sajdah (prostration) is due. */
  sajdah: boolean;
};

/**
 * One ayah of recitation: its own file (`url`), and where it sits in its surah's single file (`clip`) when the reciter
 * has surah files. Players use the clips to recite on without a pause between ayat.
 */
export type AudioTrack = { key: string; url: string; clip?: Clip };

/** A paragraph or heading taken from source HTML, as plain text (no HTML is ever injected). */
export type TextBlock = { kind: "heading" | "paragraph"; text: string };

type Pagination = { next_page: number | null };

// ---------------------------------------------------------------------------
// HTML from the API to plain text blocks
// ---------------------------------------------------------------------------

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const n = code[1]?.toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : match;
    }
    return ENTITIES[code.toLowerCase()] ?? match;
  });
}

/**
 * Splits source HTML into headings and paragraphs, keeping the words exactly
 * as written. Footnote markers (<sup>) are dropped; every other tag is removed.
 */
export function htmlToBlocks(html: string): TextBlock[] {
  const marked = html
    .replace(/<sup[^>]*>[\s\S]*?<\/sup>/gi, "")
    .replace(/<h[1-6][^>]*>/gi, "\n\u0001")
    .replace(/<\/h[1-6]>/gi, "\n")
    .replace(/<\/(p|div|li)>|<br\s*\/?>/gi, "\n");
  return marked
    .split("\n")
    .map((line) => {
      const heading = line.startsWith("\u0001");
      const text = decodeEntities(line.replace("\u0001", "").replace(/<[^>]+>/g, ""))
        .replace(/\s+/g, " ")
        .trim();
      return { kind: heading ? "heading" : "paragraph", text } as TextBlock;
    })
    .filter((b) => b.text.length > 0);
}

function cleanTranslation(html: string): string {
  return htmlToBlocks(html)
    .map((b) => b.text)
    .join(" ");
}

// ---------------------------------------------------------------------------
// Verses, audio, tafsir and surah notes
// ---------------------------------------------------------------------------

type ApiVerse = {
  verse_key: string;
  text_uthmani: string;
  sajdah_number: number | null;
  translations?: { resource_id: number; text: string }[];
};

/** Every ayah of one juz with English and Urdu translations. Cached up to 7 days. */
export async function getJuzVerses(juz: number): Promise<TonightVerse[]> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);
  const verses: TonightVerse[] = [];
  let page: number | null = 1;
  while (page) {
    const data: { verses: ApiVerse[]; pagination: Pagination } = await quranGet(`/verses/by_juz/${juz}`, {
      fields: "text_uthmani,sajdah_number",
      translations: `${TRANSLATIONS.en.id},${TRANSLATIONS.ur.id}`,
      per_page: 50,
      page,
    });
    for (const v of data.verses) {
      const text = (id: number) => cleanTranslation(v.translations?.find((t) => t.resource_id === id)?.text ?? "");
      verses.push({
        key: v.verse_key,
        arabic: v.text_uthmani,
        en: text(TRANSLATIONS.en.id),
        ur: text(TRANSLATIONS.ur.id),
        sajdah: v.sajdah_number !== null,
      });
    }
    page = data.pagination?.next_page ?? null;
  }
  return verses;
}

/**
 * Recitation audio for one juz, one file per ayah, in order, with each ayah's place in its surah's single file. The finished list is kept in Redis as one key
 * (1 day, inside the 7-day limit), so a juz in any reciter loads with a single read instead of several API pages.
 */
export async function getJuzAudio(juz: number, reciterId: number = RECITER.id): Promise<AudioTrack[]> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);
  return cached(`dio:v2:juz-audio:${reciterId}:${juz}`, QF_CACHE_LIFE.revalidate, async () => {
    const tracks: AudioTrack[] = [];
    let page: number | null = 1;
    while (page) {
      const data: { audio_files: { verse_key: string; url: string }[]; pagination: Pagination } = await quranGet(
        `/recitations/${reciterId}/by_juz/${juz}`,
        { per_page: 50, page },
      );
      for (const f of data.audio_files) {
        tracks.push({ key: f.verse_key, url: audioUrl(f.url) });
      }
      page = data.pagination?.next_page ?? null;
    }
    return withClips(tracks, reciterId);
  });
}

export type Tafsir = {
  /** The ayat this passage explains (a tafsir passage often covers several). */
  keys: string[];
  blocks: TextBlock[];
  name: string;
};

/** Tafsir for one ayah in English or Urdu. Returns null if the source has none. */
export async function getTafsir(key: string, lang: "en" | "ur"): Promise<Tafsir | null> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);
  const source = TAFSIRS[lang];
  const data = await quranGet<{ tafsir: { text: string; verses?: Record<string, unknown> } }>(
    `/tafsirs/${source.id}/by_ayah/${key}`,
  );
  const blocks = htmlToBlocks(data.tafsir.text ?? "");
  if (blocks.length === 0) return null;
  const keys = Object.keys(data.tafsir.verses ?? { [key]: true });
  return { keys: keys.length ? keys : [key], blocks, name: source.name };
}

export type SurahNote = { chapter: number; blocks: TextBlock[]; source: string };

/** "Themes and purpose" of a surah from Quran Foundation's chapter info, with its stated source. */
export async function getSurahNote(chapter: number): Promise<SurahNote | null> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);
  const data = await quranGet<{ chapter_info: { text: string; source: string } }>(`/chapters/${chapter}/info`, {
    language: "en",
  });
  const blocks = htmlToBlocks(data.chapter_info?.text ?? "");
  if (blocks.length === 0) return null;
  return { chapter, blocks, source: data.chapter_info.source || "Quran Foundation" };
}
