import "server-only";
import { cacheLife } from "next/cache";
import { cached } from "@/lib/cache/redis";
import { QF_CACHE_LIFE, quranGet } from "./api";
import { audioUrl } from "./tonight";

/**
 * Tonight's words: the words heard most often in one juz, with their word-by-word meanings from Quran Foundation
 * (shown unaltered) and the word's own audio. Picking them is plain counting, nothing is written by AI.
 * Learning the most frequent words first means a reader understands more of the night's recitation sooner.
 */

export type JuzWord = {
  /** The word without its vowel marks: used only to count forms together, never shown */
  id: string;
  /** The word as written in the mushaf (its most frequent form in this juz) */
  text: string;
  transliteration: string;
  ur: string;
  en: string;
  /** How many times it is recited in this juz */
  count: number;
  /** First ayah of the juz where it appears, e.g. "2:142" */
  firstKey: string;
  /** Word-by-word recitation (a human voice), or null */
  audio: string | null;
};

export type JuzVocabulary = {
  juz: number;
  /** All words recited in this juz */
  totalWords: number;
  /** The most frequent words, most frequent first */
  words: JuzWord[];
  /** How many of the juz's words are one of `words` */
  covered: number;
};

type ApiWord = {
  position: number;
  char_type_name: string;
  text_uthmani?: string;
  audio_url?: string | null;
  translation?: { text?: string | null };
  transliteration?: { text?: string | null };
};
type ApiVerse = { verse_key: string; words?: ApiWord[] };
type Page = { verses: ApiVerse[]; pagination?: { next_page: number | null } };

/** How many words a night's list holds: enough to matter, few enough to learn before Taraweeh */
export const JUZ_WORDS = 24;

/**
 * Removes vowel marks, Quranic annotation signs and the tatweel, and writes every alif the same way, so that
 * "ٱلَّذِينَ" and "الذين" count as one word. Only for grouping; the text shown is always the source's own.
 */
function wordId(text: string): string {
  return text
    .normalize("NFC")
    .replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g, "")
    .replace(/[آأإٱٲٳ]/g, "ا")
    .replace(/ى/g, "ي")
    .trim();
}

async function juzWords(juz: number, language: "ur" | "en"): Promise<{ key: string; word: ApiWord }[]> {
  const out: { key: string; word: ApiWord }[] = [];
  let page: number | null = 1;
  while (page) {
    const data: Page = await quranGet(`/verses/by_juz/${juz}`, {
      words: true,
      language,
      word_fields: "text_uthmani",
      per_page: 50,
      page,
    });
    for (const verse of data.verses) {
      for (const word of verse.words ?? []) {
        if (word.char_type_name === "word") out.push({ key: verse.verse_key, word });
      }
    }
    page = data.pagination?.next_page ?? null;
  }
  return out;
}

/** The `size` most frequent words of a juz. Cached at most 7 days (Developer Terms). */
export async function getJuzVocabulary(juz: number, size: number = JUZ_WORDS): Promise<JuzVocabulary> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);
  // The finished list is small, so it is kept in Redis (1 day) and tonight's words load with a single read.
  return cached(`dio:v1:juz-words:${juz}:${size}`, QF_CACHE_LIFE.revalidate, () => loadVocabulary(juz, size));
}

async function loadVocabulary(juz: number, size: number): Promise<JuzVocabulary> {
  const [ur, en] = await Promise.all([juzWords(juz, "ur"), juzWords(juz, "en")]);
  const english = new Map(en.map(({ key, word }) => [`${key}:${word.position}`, word]));

  type Tally = {
    count: number;
    firstKey: string;
    /** Each written form: how often it occurs, its audio, and each meaning given for it with its count */
    forms: Map<string, { count: number; translit: string; audio: string | null; meanings: Map<string, number> }>;
  };
  const tallies = new Map<string, Tally>();

  for (const { key, word } of ur) {
    const text = word.text_uthmani ?? "";
    const id = wordId(text);
    if (!id) continue;
    const tally = tallies.get(id) ?? { count: 0, firstKey: key, forms: new Map() };
    tally.count++;
    const e = english.get(`${key}:${word.position}`);
    const meaning = JSON.stringify([word.translation?.text ?? "", e?.translation?.text ?? ""]);
    const form = tally.forms.get(text) ?? {
      count: 0,
      translit: e?.transliteration?.text ?? word.transliteration?.text ?? "",
      audio: word.audio_url ? audioUrl(word.audio_url) : null,
      meanings: new Map<string, number>(),
    };
    form.count++;
    form.meanings.set(meaning, (form.meanings.get(meaning) ?? 0) + 1);
    tally.forms.set(text, form);
    tallies.set(id, tally);
  }

  const words: JuzWord[] = [...tallies.entries()]
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, size)
    .map(([id, tally]) => {
      // The most frequent written form, and the meaning given for it most often
      const [text, form] = [...tally.forms.entries()].sort((a, b) => b[1].count - a[1].count)[0];
      const [meaning] = [...form.meanings.entries()].sort((a, b) => b[1] - a[1])[0];
      const [ur, en] = JSON.parse(meaning) as [string, string];
      return {
        id,
        text,
        transliteration: form.translit,
        ur,
        en,
        count: tally.count,
        firstKey: tally.firstKey,
        audio: form.audio,
      };
    });

  return {
    juz,
    totalWords: ur.length,
    words,
    covered: words.reduce((sum, w) => sum + w.count, 0),
  };
}
