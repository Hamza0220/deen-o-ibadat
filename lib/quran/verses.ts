import "server-only";
import { cacheLife } from "next/cache";
import { quranGet, quranSource } from "./api";

/**
 * Verse data for display. The Arabic text is shown EXACTLY as the source
 * returns it: no trimming, replacing or "fixing" (see docs/technical-spec.md §6).
 */

export const TRANSLATIONS = {
  en: { id: 20, name: "Saheeh International" },
  ur: { id: 234, name: "Fatah Muhammad Jalandhari" },
} as const;

export type Lang = keyof typeof TRANSLATIONS;

export type Verse = {
  key: string;
  textUthmani: string;
  translation: string;
  translationName: string;
  source: ReturnType<typeof quranSource>;
};

type ApiVerse = {
  verse_key: string;
  text_uthmani: string;
  translations?: { resource_id: number; text: string }[];
};

/**
 * Translations can contain footnote markers like <sup foot_note=...>1</sup>.
 * We drop only those markers (they are links into notes we don't show),
 * then remove any remaining tags so no HTML is ever injected.
 */
function cleanTranslation(html: string): string {
  return html
    .replace(/<sup[^>]*>.*?<\/sup>/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Quran Foundation Developer Terms: website content must be refreshed from the
 * API at least every 7 days, so cached content expires within 7 days.
 */
const QF_CACHE = { revalidate: 60 * 60 * 24, expire: 60 * 60 * 24 * 7 } as const;

/** One verse with its translation, refreshed daily and never older than 7 days. */
export async function getVerse(key: string, lang: Lang = "en"): Promise<Verse> {
  "use cache";
  cacheLife(QF_CACHE);
  const t = TRANSLATIONS[lang];
  const data = await quranGet<{ verse: ApiVerse }>(`/verses/by_key/${key}`, {
    fields: "text_uthmani",
    translations: t.id,
  });
  const translation = data.verse.translations?.find((x) => x.resource_id === t.id)?.text ?? "";
  return {
    key: data.verse.verse_key,
    textUthmani: data.verse.text_uthmani,
    translation: cleanTranslation(translation),
    translationName: t.name,
    source: quranSource(),
  };
}

/** Several verses at once (in parallel). Failed ones are left out, never faked. */
export async function getVerses(keys: string[], lang: Lang = "en"): Promise<Verse[]> {
  const results = await Promise.allSettled(keys.map((k) => getVerse(k, lang)));
  return results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
}

/** Human-readable source line for any verse we show. */
export function sourceLabel(verse: Verse): string {
  const text = verse.source === "quran-foundation" ? "Quran Foundation" : "Quran.com";
  return `Arabic: ${text} · Translation: ${verse.translationName}`;
}
