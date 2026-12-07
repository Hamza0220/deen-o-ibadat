import "server-only";
import { getHadith } from "@/lib/hadith";
import { getRecitationRange, type WordTiming } from "@/lib/quran/recitation";
import { getVerse, TRANSLATIONS } from "@/lib/quran/verses";
import { getVerseWords } from "@/lib/quran/words";
import { ISLANDS, type Island } from "./islands";

/**
 * Everything one island needs, gathered from the existing sources: ayah text
 * and translations and word meanings (Quran Foundation), recitation with word
 * timings (Mishary al-Afasy), and hadith (Hadith API). Nothing is written,
 * shortened or changed here: quiz answers are the source words themselves.
 */

export type KidsWord = { position: number; text: string; ur: string; en: string };
export type KidsAudio = { url: string; timings: WordTiming[] };

export type KidsAyah = {
  kind: "ayah";
  key: string;
  words: KidsWord[];
  urdu: string;
  english: string;
  audio: KidsAudio | null;
};

export type KidsHadith = {
  kind: "hadith";
  collection: string;
  number: number;
  arabic: string;
  urdu: string;
  english: string;
  url: string;
};

export type KidsSource = KidsAyah | KidsHadith;

/** Ids and names of islands, for the "which island is this ayah from?" quiz. */
export type IslandChoice = { id: string; en: string; ur: string; landmark: Island["landmark"]; hue: string };

export type KidsQuiz =
  | { kind: "complete"; key: string; words: KidsWord[]; missing: number; options: KidsWord[] }
  | { kind: "which-island"; audio: KidsAudio; key: string; answer: string; options: IslandChoice[] };

export type IslandContent = { sources: KidsSource[]; quiz: KidsQuiz[] };

export const TRANSLATION_NAMES = { ur: TRANSLATIONS.ur.name, en: TRANSLATIONS.en.name } as const;

/** One ayah ready for children: its words in order, both translations and its recitation. */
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
    kind: "ayah",
    key,
    words,
    urdu: verse.urdu,
    english: verse.translation,
    audio: recited ? { url: recited.url, timings: recited.words } : null,
  };
}

async function getKidsHadith(n: number): Promise<KidsHadith> {
  const h = await getHadith("bukhari", n);
  return { kind: "hadith", collection: h.collection, number: h.number, arabic: h.arabic, urdu: h.urdu, english: h.english, url: h.url };
}

/**
 * A stable number from a string (FNV-1a with a final mix), so a quiz looks the same on every visit while the
 * right answer still lands in a different place from one quiz to the next.
 */
function seed(text: string): number {
  let h = 0x811c9dc5;
  for (const ch of text) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

/** The answer placed among the other options at a stable slot chosen by `by`. */
function placeAnswer<T>(answer: T, others: T[], by: number): T[] {
  const slot = by % (others.length + 1);
  return [...others.slice(0, slot), answer, ...others.slice(slot)];
}

function rotate<T>(items: T[], by: number): T[] {
  const k = items.length ? by % items.length : 0;
  return [...items.slice(k), ...items.slice(0, k)];
}

/** "Complete the ayah": hide the longest word and offer it with two other words of the same ayah. */
function completeQuiz(ayah: KidsAyah): KidsQuiz | null {
  const words = ayah.words;
  if (words.length < 3) return null;
  const missing = [...words].sort((a, b) => b.text.length - a.text.length)[0];
  const others = words.filter((w) => w.text !== missing.text);
  const distinct = others.filter((w, i) => others.findIndex((o) => o.text === w.text) === i);
  if (distinct.length < 2) return null;
  const picks = rotate(distinct, seed(ayah.key)).slice(0, 2);
  return {
    kind: "complete",
    key: ayah.key,
    words,
    missing: missing.position,
    options: placeAnswer(missing, picks, seed(ayah.key + "o")),
  };
}

/** "Which island is this from?": hear the ayah, choose between this island and two others. */
function whichIslandQuiz(island: Island, ayah: KidsAyah): KidsQuiz | null {
  if (!ayah.audio) return null;
  const others = ISLANDS.filter((i) => i.ready && i.id !== island.id);
  if (others.length < 2) return null;
  const choice = (i: Island): IslandChoice => ({ id: i.id, en: i.en, ur: i.ur, landmark: i.landmark, hue: i.hue });
  const options = placeAnswer(choice(island), rotate(others, seed(island.id)).slice(0, 2).map(choice), seed(island.id + "q"));
  return {
    kind: "which-island",
    audio: ayah.audio,
    key: ayah.key,
    answer: island.id,
    options,
  };
}

/** Sources and quiz of one island. A source that fails to load is left out, never faked. */
export async function getIslandContent(island: Island): Promise<IslandContent> {
  const settled = await Promise.allSettled(
    island.sources.map((s) => (s.kind === "ayah" ? getKidsAyah(s.key) : getKidsHadith(s.n))),
  );
  const sources = settled.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
  const practice = sources.find((s): s is KidsAyah => s.kind === "ayah" && s.key === island.practice);
  const quiz = practice
    ? [completeQuiz(practice), whichIslandQuiz(island, practice)].filter((q): q is KidsQuiz => q !== null)
    : [];
  return { sources, quiz };
}
