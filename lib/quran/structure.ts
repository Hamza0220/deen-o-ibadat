import "server-only";
import { cacheLife } from "next/cache";
import { QF_CACHE_LIFE, quranGet } from "./api";

/** Structure of the Quran (surahs and juz). Fetched from the API, never hand-typed. */

export type Chapter = {
  id: number;
  nameSimple: string;
  nameArabic: string;
  translatedName: string;
  /** Meaning of the name in Urdu (Quran Foundation), "" if the API has none */
  translatedNameUr: string;
  versesCount: number;
  revelationPlace: string;
  /** True when a bismillah is shown before ayah 1 (false for Al-Fatihah and At-Tawbah). */
  bismillahPre: boolean;
};

export type Juz = {
  number: number;
  /** e.g. { "2": "142-252" } : surah number to ayah range */
  verseMapping: Record<string, string>;
  versesCount: number;
  firstKey: string;
  lastKey: string;
};

type ApiChapter = {
  id: number;
  name_simple: string;
  name_arabic: string;
  verses_count: number;
  revelation_place: string;
  bismillah_pre: boolean;
  translated_name?: { name: string };
};

type ApiJuz = {
  juz_number: number;
  verse_mapping: Record<string, string>;
  verses_count: number;
};

export async function getChapters(): Promise<Chapter[]> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);
  const [data, urdu] = await Promise.all([
    quranGet<{ chapters: ApiChapter[] }>("/chapters", { language: "en" }),
    quranGet<{ chapters: ApiChapter[] }>("/chapters", { language: "ur" }).catch(() => ({ chapters: [] })),
  ]);
  // The API falls back to English when it has no Urdu name, so only keep real Urdu.
  const urduNames = new Map(
    urdu.chapters
      .filter((c) => c.translated_name?.name && /[؀-ۿ]/.test(c.translated_name.name))
      .map((c) => [c.id, c.translated_name!.name]),
  );
  return data.chapters.map((c) => ({
    id: c.id,
    nameSimple: c.name_simple,
    nameArabic: c.name_arabic,
    translatedName: c.translated_name?.name ?? "",
    translatedNameUr: urduNames.get(c.id) ?? "",
    versesCount: c.verses_count,
    revelationPlace: c.revelation_place,
    bismillahPre: c.bismillah_pre,
  }));
}

/** All 30 juz. The API can return each juz twice, so entries are de-duplicated. */
export async function getJuzs(): Promise<Juz[]> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);
  const data = await quranGet<{ juzs: ApiJuz[] }>("/juzs");
  const byNumber = new Map<number, ApiJuz>();
  for (const j of data.juzs) if (!byNumber.has(j.juz_number)) byNumber.set(j.juz_number, j);

  return [...byNumber.values()]
    .sort((a, b) => a.juz_number - b.juz_number)
    .map((j) => {
      const surahs = Object.keys(j.verse_mapping).map(Number).sort((a, b) => a - b);
      const first = surahs[0];
      const last = surahs[surahs.length - 1];
      const firstAyah = j.verse_mapping[String(first)].split("-")[0];
      const lastAyah = j.verse_mapping[String(last)].split("-")[1];
      return {
        number: j.juz_number,
        verseMapping: j.verse_mapping,
        versesCount: j.verses_count,
        firstKey: `${first}:${firstAyah}`,
        lastKey: `${last}:${lastAyah}`,
      };
    });
}

/** "Al-Baqarah 2:142 to 2:252" style label for a juz. */
export function describeJuz(juz: Juz, chapters: Chapter[]): string {
  const name = (key: string) => chapters.find((c) => c.id === Number(key.split(":")[0]))?.nameSimple ?? "";
  const start = `${name(juz.firstKey)} ${juz.firstKey}`;
  const end = `${name(juz.lastKey)} ${juz.lastKey}`;
  return `${start} to ${end}`;
}
