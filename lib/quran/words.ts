import "server-only";
import { cacheLife } from "next/cache";
import { QF_CACHE_LIFE, quranGet } from "./api";

/**
 * Word-by-word meanings of one ayah, from the Quran Foundation API
 * (`language` picks the word translation: "ur" Urdu, "en" English).
 * Shown unaltered; nothing here is written or changed by AI.
 */

export type WordMeaning = {
  /** Word number inside the ayah (1-based) */
  position: number;
  indopak: string;
  uthmani: string;
  transliteration: string;
  en: string;
  ur: string;
};

type ApiWord = {
  position: number;
  char_type_name: string;
  text_indopak_nastaleeq?: string;
  text_qpc_hafs?: string;
  translation?: { text?: string | null };
  transliteration?: { text?: string | null };
};

const WORD_FIELDS = "text_indopak_nastaleeq,text_qpc_hafs,position,char_type_name";

/** Meanings for every word of `key` (e.g. "2:255"). Cached at most 7 days (Developer Terms). */
export async function getVerseWords(key: string): Promise<WordMeaning[]> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);
  const [ur, en] = await Promise.all(
    (["ur", "en"] as const).map((language) =>
      quranGet<{ verse: { words: ApiWord[] } }>(`/verses/by_key/${key}`, {
        words: true,
        language,
        word_fields: WORD_FIELDS,
      }),
    ),
  );
  const english = new Map(en.verse.words.map((w) => [w.position, w]));
  return ur.verse.words
    .filter((w) => w.char_type_name === "word")
    .map((w) => {
      const e = english.get(w.position);
      return {
        position: w.position,
        indopak: w.text_indopak_nastaleeq ?? "",
        uthmani: w.text_qpc_hafs ?? "",
        transliteration: e?.transliteration?.text ?? w.transliteration?.text ?? "",
        en: e?.translation?.text ?? "",
        ur: w.translation?.text ?? "",
      };
    });
}
