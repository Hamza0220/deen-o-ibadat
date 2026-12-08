import "server-only";
import { getRecitationRange, type WordTiming } from "@/lib/quran/recitation";
import { getVerse, TRANSLATIONS } from "@/lib/quran/verses";
import { getVerseWords } from "@/lib/quran/words";
import { placeAnswer, seed } from "./pick";
import { getSalahStepsContent, getSalahWordsContent, type SalahStepsContent, type SalahWordsContent } from "./salah-content";
import { NOORANI_AYAT, SINGLE_LETTER_AYAT, type Stage } from "./stages";
import { getTajweed } from "./tajweed";
import type { TajweedPiece } from "./tajweed-rules";

/**
 * Everything one stage needs, gathered from the existing sources: ayah text, translations and word meanings
 * (Quran Foundation), recitation with word timings (Mishary al-Afasy), and the Urdu translation read aloud
 * by Shamshad Ali Khan (everyayah.com). Nothing is written, shortened or changed here: quiz answers are the
 * source words themselves.
 */

export type KidsWord = { position: number; text: string; ur: string; en: string };
export type KidsAudio = { url: string; timings: WordTiming[] };

export type KidsAyah = {
  key: string;
  words: KidsWord[];
  urdu: string;
  english: string;
  audio: KidsAudio | null;
  /** The Urdu translation read aloud (a human voice, never text-to-speech) */
  urduAudio: string;
};

/** One group of opening letters, e.g. "الٓمٓ", with the reciter's voice for just that word */
export type NooraniWord = { key: string; text: string; letters: string[]; audio: KidsAudio | null };

export type CompleteQuiz = { kind: "complete"; key: string; words: KidsWord[]; missing: number; options: KidsWord[] };
export type LetterQuiz = { kind: "letter"; key: string; audio: KidsAudio; answer: string; options: string[] };

/** An ayah for reciting after the Qari, with its tajweed colours (null if the source has none) */
export type QiratAyah = KidsAyah & { tajweed: TajweedPiece[] | null };

export type StageContent =
  | { kind: "ayat"; ayat: KidsAyah[]; quiz: CompleteQuiz | null }
  | { kind: "letters"; noorani: NooraniWord[]; quiz: LetterQuiz | null }
  | { kind: "qirat"; ayat: QiratAyah[]; quiz: CompleteQuiz | null }
  | SalahStepsContent
  | SalahWordsContent;

export const TRANSLATION_NAMES = { ur: TRANSLATIONS.ur.name, en: TRANSLATIONS.en.name } as const;
export const URDU_VOICE = { name: "Shamshad Ali Khan", source: "everyayah.com" } as const;

/** Urdu translation audio, one file per ayah: SSSAAA.mp3 */
function urduAudioUrl(key: string): string {
  const [surah, ayah] = key.split(":").map((n) => n.padStart(3, "0"));
  return `https://everyayah.com/data/translations/urdu_shamshad_ali_khan_46kbps/${surah}${ayah}.mp3`;
}

/** One ayah ready for children: its words in order, both translations, its recitation and the Urdu voice. */
export async function getKidsAyah(key: string): Promise<KidsAyah> {
  const [verse, meanings, recitation] = await Promise.all([
    getVerse(key),
    getVerseWords(key),
    getRecitationRange(key, key).catch(() => []),
  ]);
  // The Arabic shown is the verse text split at its spaces. If that does not line up one-to-one with the
  // word list (for example a pause mark written as its own token), each word's own text is used instead.
  const tokens = verse.textUthmani.split(/\s+/).filter(Boolean);
  const aligned = tokens.length === meanings.length;
  const words = meanings.map((m, i) => ({
    position: m.position,
    text: aligned ? tokens[i] : m.uthmani,
    ur: m.ur,
    en: m.en,
  }));
  const recited = recitation[0];
  return {
    key,
    words,
    urdu: verse.urdu,
    english: verse.translation,
    audio: recited ? { url: recited.url, timings: recited.words } : null,
    urduAudio: urduAudioUrl(key),
  };
}

async function getQiratAyah(key: string): Promise<QiratAyah> {
  const [ayah, tajweed] = await Promise.all([getKidsAyah(key), getTajweed(key).catch(() => null)]);
  return { ...ayah, tajweed };
}

/** "Complete the ayah": hide the longest word and offer it with two other words of the same ayah. */
function completeQuiz(ayah: KidsAyah): CompleteQuiz | null {
  const words = ayah.words;
  if (words.length < 3) return null;
  const missing = [...words].sort((a, b) => b.text.length - a.text.length)[0];
  const others = words.filter((w) => w.text !== missing.text);
  const distinct = others.filter((w, i) => others.findIndex((o) => o.text === w.text) === i);
  if (distinct.length < 2) return null;
  const start = seed(ayah.key) % distinct.length;
  const picks = [...distinct.slice(start), ...distinct.slice(0, start)].slice(0, 2);
  return {
    kind: "complete",
    key: ayah.key,
    words,
    missing: missing.position,
    options: placeAnswer(missing, picks, seed(ayah.key + "o")),
  };
}

/** Arabic letters of a word, without its vowel and madd marks: "الٓمٓ" → ا ل م */
const lettersOf = (text: string) => [...text].filter((ch) => /[ء-ي]/.test(ch));

async function getNooraniWord(key: string): Promise<NooraniWord> {
  const ayah = await getKidsAyah(key);
  const first = ayah.words[0];
  const timing = ayah.audio?.timings.find(([position]) => position === first.position);
  return {
    key,
    text: first.text,
    letters: lettersOf(first.text),
    audio: ayah.audio && timing ? { url: ayah.audio.url, timings: [timing] } : null,
  };
}

/** "Which letter did you hear?": the reciter says one single-letter opening (ص, ق or ن); the child picks it. */
function letterQuiz(noorani: NooraniWord[]): LetterQuiz | null {
  const singles = noorani.filter((w) => (SINGLE_LETTER_AYAT as readonly string[]).includes(w.key) && w.audio);
  if (singles.length < 3) return null;
  const pick = singles[seed("letters") % singles.length];
  const answer = pick.letters[0];
  const others = singles.filter((w) => w !== pick).map((w) => w.letters[0]);
  return { kind: "letter", key: pick.key, audio: pick.audio!, answer, options: placeAnswer(answer, others, seed("letters-o")) };
}

/** Content of one stage. A source that fails to load is left out, never faked. */
export async function getStageContent(stage: Stage): Promise<StageContent> {
  if (stage.kind === "letters") {
    const settled = await Promise.allSettled(NOORANI_AYAT.map(getNooraniWord));
    const noorani = settled.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
    return { kind: "letters", noorani, quiz: letterQuiz(noorani) };
  }
  if (stage.kind === "salah-steps") return getSalahStepsContent();
  if (stage.kind === "salah-words") return getSalahWordsContent();
  if (stage.kind === "qirat") {
    const settled = await Promise.allSettled(stage.ayat.map(getQiratAyah));
    const ayat = settled.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
    // The longest ayah makes the best "which word is missing?" question.
    const practice = [...ayat].sort((a, b) => b.words.length - a.words.length)[0];
    return { kind: "qirat", ayat, quiz: practice ? completeQuiz(practice) : null };
  }
  const settled = await Promise.allSettled(stage.ayat.map(getKidsAyah));
  const ayat = settled.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
  const practice = ayat.find((a) => a.key === stage.practice);
  return { kind: "ayat", ayat, quiz: practice ? completeQuiz(practice) : null };
}
