import "server-only";
import { cacheLife } from "next/cache";
import { QF_CACHE_LIFE, quranGet } from "./api";
import { TRANSLATIONS, translationText } from "./verses";

/**
 * Every ayah of one surah with its Urdu and English translation, for reading one ayah at a time (Asaan mode).
 * The Arabic is shown exactly as the source returns it. Fetched in pages of 50 and cached like every QF answer.
 */

export type SurahAyah = { key: string; arabic: string; urdu: string; english: string };

type ApiVerse = { verse_key: string; text_uthmani: string; translations?: { resource_id: number; text: string }[] };

export async function getSurahAyat(chapter: number, versesCount: number): Promise<SurahAyah[]> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);
  const pages = Math.ceil(versesCount / 50);
  const results = await Promise.all(
    Array.from({ length: pages }, (_, i) =>
      quranGet<{ verses: ApiVerse[] }>(`/verses/by_chapter/${chapter}`, {
        fields: "text_uthmani",
        translations: `${TRANSLATIONS.en.id},${TRANSLATIONS.ur.id}`,
        per_page: 50,
        page: i + 1,
      }),
    ),
  );
  return results
    .flatMap((r) => r.verses)
    .map((v) => ({
      key: v.verse_key,
      arabic: v.text_uthmani,
      urdu: translationText(v, "ur"),
      english: translationText(v, "en"),
    }));
}
