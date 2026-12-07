import "server-only";
import { cacheLife } from "next/cache";
import { QF_CACHE_LIFE, quranGetLarge } from "./api";
import { TRANSLATIONS } from "./verses";

/**
 * Quran search over Quran Foundation text: Arabic (imlaei script), Urdu
 * (Fatah Muhammad Jalandhari) and English (Saheeh International). The whole
 * text is fetched from Quran Foundation and kept in the server cache for at
 * most 7 days (Developer Terms); nothing is stored in this repository.
 */

type Row = { key: string; ar: string; ur: string; en: string; arN: string; urN: string; enN: string };

export type SearchHit = { key: string; ar: string; ur: string; en: string };
export type SearchResult = { query: string; total: number; hits: SearchHit[] };

/** Arabic-script text without vowel marks, with letter variants unified (Arabic and Urdu spellings). */
export function normalizeArabicScript(text: string): string {
  return text
    .normalize("NFC")
    .replace(/[ؐ-ًؚ-ٰٟۖ-ۭ࣓-ࣿـ]/g, "") // marks, tatweel
    .replace(/[آأإٱ]/g, "ا") // alef forms → alef
    .replace(/[ىیے]/g, "ي") // alef maqsura, Urdu yeh, bari yeh → yeh
    .replace(/ک/g, "ك") // Urdu kaf → kaf
    .replace(/[ہھة]/g, "ه") // Urdu heh forms, teh marbuta → heh
    .replace(/ؤ/g, "و") // waw with hamza → waw
    .replace(/ئ/g, "ي") // yeh with hamza → yeh
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeLatin(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // Allāh → allah
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Removes footnote markers and tags from translation text. */
function plain(text: string): string {
  return text
    .replace(/<sup[^>]*>.*?<\/sup>/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

type ApiTranslation = { verse_key: string; text: string };
type ApiVerse = { verse_key: string; text_imlaei: string };

async function getIndex(): Promise<Row[]> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);
  const [arabic, urdu, english] = await Promise.all([
    quranGetLarge<{ verses: ApiVerse[] }>("/quran/verses/imlaei"),
    quranGetLarge<{ translations: ApiTranslation[] }>(`/quran/translations/${TRANSLATIONS.ur.id}`, {
      fields: "verse_key",
    }),
    quranGetLarge<{ translations: ApiTranslation[] }>(`/quran/translations/${TRANSLATIONS.en.id}`, {
      fields: "verse_key",
    }),
  ]);
  const ur = new Map(urdu.translations.map((t) => [t.verse_key, plain(t.text)]));
  const en = new Map(english.translations.map((t) => [t.verse_key, plain(t.text)]));
  return arabic.verses.map((v) => {
    const u = ur.get(v.verse_key) ?? "";
    const e = en.get(v.verse_key) ?? "";
    return {
      key: v.verse_key,
      ar: v.text_imlaei,
      ur: u,
      en: e,
      arN: ` ${normalizeArabicScript(v.text_imlaei)} `,
      urN: ` ${normalizeArabicScript(u)} `,
      enN: ` ${normalizeLatin(e)} `,
    };
  });
}

const ARABIC_SCRIPT = /[؀-ۿ]/;
export const SEARCH_LIMIT = 40;

/**
 * Every word of the query must appear in the ayah (Arabic-script queries
 * search the Arabic and the Urdu; others search the English). "2:255" opens
 * that ayah directly.
 */
export async function searchQuran(query: string): Promise<SearchResult> {
  const rows = await getIndex();
  const trimmed = query.trim();

  const ref = /^(\d{1,3})\s*[:.]\s*(\d{1,3})$/.exec(trimmed);
  if (ref) {
    const row = rows.find((r) => r.key === `${Number(ref[1])}:${Number(ref[2])}`);
    return {
      query: trimmed,
      total: row ? 1 : 0,
      hits: row ? [{ key: row.key, ar: row.ar, ur: row.ur, en: row.en }] : [],
    };
  }

  const arabic = ARABIC_SCRIPT.test(trimmed);
  const words = (arabic ? normalizeArabicScript(trimmed) : normalizeLatin(trimmed)).split(" ").filter(Boolean);
  if (words.length === 0) return { query: trimmed, total: 0, hits: [] };

  const hits: SearchHit[] = [];
  let total = 0;
  for (const r of rows) {
    const match = arabic
      ? words.every((w) => r.arN.includes(w)) || words.every((w) => r.urN.includes(w))
      : words.every((w) => r.enN.includes(w));
    if (!match) continue;
    total++;
    if (hits.length < SEARCH_LIMIT) hits.push({ key: r.key, ar: r.ar, ur: r.ur, en: r.en });
  }
  return { query: trimmed, total, hits };
}
