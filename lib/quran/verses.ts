import "server-only";
import { cacheLife } from "next/cache";
import { QF_CACHE_LIFE, quranGet, quranSource } from "./api";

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
  /** English translation (Saheeh International) */
  translation: string;
  translationName: string;
  /** Urdu translation (Fatah Muhammad Jalandhari) */
  urdu: string;
  urduName: string;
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

/** Text of one translation from an API verse, cleaned of footnote markers and tags. */
export function translationText(verse: { translations?: { resource_id: number; text: string }[] }, lang: Lang): string {
  return cleanTranslation(verse.translations?.find((x) => x.resource_id === TRANSLATIONS[lang].id)?.text ?? "");
}

/** One verse with its English and Urdu translations, refreshed daily and never older than 7 days. */
export async function getVerse(key: string): Promise<Verse> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);
  const data = await quranGet<{ verse: ApiVerse }>(`/verses/by_key/${key}`, {
    fields: "text_uthmani",
    translations: `${TRANSLATIONS.en.id},${TRANSLATIONS.ur.id}`,
  });
  return {
    key: data.verse.verse_key,
    textUthmani: data.verse.text_uthmani,
    translation: translationText(data.verse, "en"),
    translationName: TRANSLATIONS.en.name,
    urdu: translationText(data.verse, "ur"),
    urduName: TRANSLATIONS.ur.name,
    source: quranSource(),
  };
}

/** Several verses at once (in parallel). Failed ones are left out, never faked. */
export async function getVerses(keys: string[]): Promise<Verse[]> {
  const results = await Promise.allSettled(keys.map((k) => getVerse(k)));
  return results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
}

/** Human-readable source line for any verse we show, for the English or Urdu translation. */
export function sourceLabel(verse: Verse, lang: Lang = "en"): string {
  const text = verse.source === "quran-foundation" ? "Quran Foundation" : "Quran.com";
  return `Arabic: ${text} · Translation: ${lang === "ur" ? verse.urduName : verse.translationName}`;
}
