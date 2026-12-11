import "server-only";
import { cacheLife } from "next/cache";

/**
 * The 99 names as listed in Jami' at-Tirmidhi 3507, taken out of the hadith's own text: the Arabic names, their
 * Urdu meaning (the Urdu edition) and their English meaning and transliteration (the English edition). Nothing is
 * written or translated by us or by AI; each field is a piece of the source, shown unaltered. The Urdu edition
 * gives the list as 99 numbered-by-order entries, and the Arabic and English texts are lined up to it by reading
 * order (the Arabic by its letters, ignoring vowel marks). If the three sources ever fail to line up to exactly 99,
 * nothing is returned rather than a wrong list.
 *
 * Its chain is graded weak by the scholars shown on the names page (SourcedHadith), and many of the names are in
 * the Quran; the page says so.
 */

export type AllahName = {
  /** 1 to 99, in the order of the hadith */
  n: number;
  /** The name with its vowel marks, as written in the Arabic text */
  ar: string;
  /** English transliteration, as the English edition gives it */
  translit: string;
  /** Meaning in Urdu (empty when the Urdu edition gives none) */
  ur: string;
  /** Meaning in English, as the English edition gives it */
  en: string;
};

const CDN = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions";
export const NAMES_HADITH = { collection: "tirmidhi", number: 3507 } as const;

/** Vowel marks, Quranic signs, tatweel and directional marks, removed only to compare letters */
const MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭـ‎‏]/g;
const norm = (text: string) =>
  text
    .normalize("NFC")
    .replace(MARKS, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, "");

/**
 * True when a word of the Quran is this name. The letters are compared without vowel marks and without alif,
 * because the Uthmani script often writes a long "a" with a small alif (ٱلسَّلَٰمُ) where the hadith writes a
 * full one (السَّلاَمُ). Only used to find which recited word is a name; nothing shown is changed.
 */
export function isSameName(word: string, name: string): boolean {
  const skeleton = (text: string) => norm(text).replace(/ا/g, "");
  return skeleton(word) === skeleton(name);
}

async function edition(language: "ara" | "eng" | "urd"): Promise<string> {
  for (const ext of ["min.json", "json"]) {
    const res = await fetch(`${CDN}/${language}-tirmidhi/${NAMES_HADITH.number}.${ext}`);
    if (res.ok) return ((await res.json()) as { hadiths: { text: string }[] }).hadiths[0].text;
  }
  throw new Error(`Hadith API: ${language} tirmidhi ${NAMES_HADITH.number} unavailable`);
}

function parse(ara: string, eng: string, urd: string): AllahName[] {
  // Urdu anchor: «الرحمن» ”meaning“ (the meaning is missing for a few)
  const urdu = [...urd.matchAll(/«([^»]+)»\s*(?:”([^”]+)“)?/g)].map((m) => ({ ar: m[1].trim(), ur: m[2]?.trim() ?? "" }));

  // Arabic: walk the words after "huwa Allahu alladhi la ilaha illa huwa", gathering the letters of each name
  const words = ara.split(/\s+/);
  const start = words.findIndex(
    (w, i) => norm(w) === "هو" && norm(words[i + 1] ?? "") === "الله" && norm(words[i + 2] ?? "") === "الذي",
  );
  if (start < 0) return [];
  const arabic: string[] = [];
  let i = start;
  for (const entry of urdu) {
    const want = norm(entry.ar);
    if (want === "الله") {
      const end = words.findIndex((w, k) => k > i + 3 && norm(w) === "هو" && norm(words[k - 1]) === "الا");
      if (end < 0) return [];
      arabic.push(words[i + 1]);
      i = end + 1;
      continue;
    }
    let gathered = "";
    const used: string[] = [];
    while (i < words.length && norm(gathered) !== want && norm(gathered).length <= want.length) {
      gathered += words[i];
      used.push(words[i]);
      i++;
    }
    if (norm(gathered) !== want) return [];
    arabic.push(used.join(" "));
  }

  // English: each name is "the Meaning (Transliteration)"; a lowercase bracket is an explanation of the meaning
  const list = eng.slice(eng.indexOf("He is Allah"));
  const english: { meaning: string; translit: string }[] = [];
  let last = 0;
  for (const m of list.matchAll(/\(([A-ZĀʿ‘`'][^)]*)\)/g)) {
    const meaning = list
      .slice(last, m.index)
      .replace(/^[\s,.:;“”"]+/, "")
      .replace(/^(He is Allah,|the)\s+/i, "")
      .replace(/\s+/g, " ")
      .trim();
    english.push({ meaning, translit: m[1] });
    last = m.index + m[0].length;
  }

  if (urdu.length !== 99 || arabic.length !== 99 || english.length !== 99) return [];
  return urdu.map((u, k) => ({
    n: k + 1,
    ar: arabic[k],
    translit: english[k].translit,
    ur: u.ur,
    en: english[k].meaning,
  }));
}

/** The 99 names, or an empty list if the source could not be read exactly. Cached for a day. */
export async function getNames(): Promise<AllahName[]> {
  "use cache";
  cacheLife({ revalidate: 60 * 60 * 24, expire: 60 * 60 * 24 * 7 });
  const [ara, eng, urd] = await Promise.all([edition("ara"), edition("eng"), edition("urd")]);
  return parse(ara, eng, urd);
}
