import "server-only";
import { cacheLife } from "next/cache";
import { cached } from "@/lib/cache/redis";
import { LETTERS, NOORANI_AYAT } from "@/lib/kids/stages";
import { QF_CACHE_LIFE, quranGet } from "@/lib/quran/api";
import { audioUrl } from "@/lib/quran/tonight";

/**
 * The Noorani Qaida tutor's lessons, built only from the Quran's own words and a Qari's real voice
 * (Quran Foundation's word-by-word recitation). Choosing the words is plain counting and sorting: no word,
 * sound or explanation is written or spoken by AI. A word whose audio is missing is left out, never faked.
 */

export type QaidaItem = {
  /** "1:1:2": surah, ayah, word position */
  id: string;
  /** What is read, as written in the mushaf (Uthmani, KFGQPC Hafs) */
  text: string;
  /** For the letters lesson: the letter being taught; the word is its example */
  letter?: { char: string; en: string; ur: string };
  transliteration: string;
  ur: string;
  en: string;
  /** The Qari reading this word */
  audio: string;
  /** "1:1" */
  verseKey: string;
};

export type QaidaLesson = {
  id: string;
  number: number;
  en: string;
  ur: string;
  /** Interface words: what the learner does in this lesson */
  aboutEn: string;
  aboutUr: string;
  items: QaidaItem[];
};

type ApiWord = {
  position: number;
  char_type_name: string;
  text_qpc_hafs?: string;
  audio_url?: string | null;
  translation?: { text?: string | null };
  transliteration?: { text?: string | null };
};
type ApiVerse = { verse_key: string; words?: ApiWord[] };

/** Al-Fatiha and the last 22 surahs of the mushaf: the ones learners meet first */
const CHAPTERS = [1, ...Array.from({ length: 22 }, (_, i) => 93 + i)];
/** Whole surahs read word by word at the end of the course */
const READ_ALONG = [1, 112];

/** Vowel marks and Quranic signs, removed only to compare letters; the text shown is always the source's own */
const MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;
const bare = (text: string) => text.normalize("NFC").replace(MARKS, "");

/** The letter a word starts with, in the Qaida's alphabet (hamza on a seat counts as hamza) */
function firstLetter(text: string): string {
  const first = bare(text)[0] ?? "";
  if ("أإؤئء".includes(first)) return "ء";
  if ("آٱٲٳا".includes(first)) return "ا";
  if (first === "ى") return "ي";
  if (first === "ة") return "ه";
  return first;
}

type Word = Omit<QaidaItem, "letter">;

function toWord(verseKey: string, word: ApiWord, english: ApiWord | undefined): Word | null {
  const text = word.text_qpc_hafs?.trim();
  if (word.char_type_name !== "word" || !text || !word.audio_url) return null;
  return {
    id: `${verseKey}:${word.position}`,
    text,
    transliteration: english?.transliteration?.text ?? word.transliteration?.text ?? "",
    ur: word.translation?.text ?? "",
    en: english?.translation?.text ?? "",
    audio: audioUrl(word.audio_url),
    verseKey,
  };
}

async function chapterWords(chapter: number): Promise<Word[]> {
  const fetchIn = (language: "ur" | "en") =>
    quranGet<{ verses: ApiVerse[] }>(`/verses/by_chapter/${chapter}`, {
      words: true,
      language,
      word_fields: "text_qpc_hafs",
      per_page: 50,
    });
  const [ur, en] = await Promise.all([fetchIn("ur"), fetchIn("en")]);
  const english = new Map(
    en.verses.flatMap((v) => (v.words ?? []).map((w) => [`${v.verse_key}:${w.position}`, w] as const)),
  );
  return ur.verses.flatMap((verse) =>
    (verse.words ?? []).flatMap((word) => {
      const made = toWord(verse.verse_key, word, english.get(`${verse.verse_key}:${word.position}`));
      return made ? [made] : [];
    }),
  );
}

/** The opening letters of a surah (its first word), read by the Qari */
async function openingLetters(key: string): Promise<Word | null> {
  const [ur, en] = await Promise.all(
    (["ur", "en"] as const).map((language) =>
      quranGet<{ verse: ApiVerse }>(`/verses/by_key/${key}`, { words: true, language, word_fields: "text_qpc_hafs" }),
    ),
  );
  const word = ur.verse.words?.find((w) => w.char_type_name === "word");
  if (!word) return null;
  return toWord(key, word, en.verse.words?.find((w) => w.position === word.position));
}

/** Distinct words (by written form), in mushaf order */
function distinct(words: Word[]): Word[] {
  const seen = new Set<string>();
  return words.filter((w) => {
    if (seen.has(w.text)) return false;
    seen.add(w.text);
    return true;
  });
}

async function loadLessons(): Promise<QaidaLesson[]> {
  const chapters = await Promise.all(CHAPTERS.map((c) => chapterWords(c).catch(() => [] as Word[])));
  const all = chapters.flat();
  const unique = distinct(all);

  // Each letter with the first word in these surahs that begins with it
  const letters = LETTERS.flatMap((letter): QaidaItem[] => {
    const word = unique.find((w) => firstLetter(w.text) === letter.char);
    return word ? [{ ...word, letter }] : [];
  });

  const openings = (await Promise.all(NOORANI_AYAT.map((k) => openingLetters(k).catch(() => null)))).filter(
    (w): w is Word => w !== null,
  );

  const length = (w: Word) => bare(w.text).length;
  const short = unique.filter((w) => length(w) === 2 || length(w) === 3).slice(0, 24);
  const longer = unique.filter((w) => length(w) >= 4 && length(w) <= 6).slice(0, 24);
  const [fatiha, ikhlas] = READ_ALONG.map((chapter) => all.filter((w) => w.verseKey.startsWith(`${chapter}:`)));

  const lessons: Omit<QaidaLesson, "number">[] = [
    {
      id: "letters",
      en: "The letters",
      ur: "حروفِ تہجی",
      aboutEn: "Hear each letter's name, then a Quran word that begins with it.",
      aboutUr: "پہلے حرف کا نام سنیں، پھر قرآن کا ایک لفظ جو اسی حرف سے شروع ہوتا ہے۔",
      items: letters,
    },
    {
      id: "openings",
      en: "Opening letters",
      ur: "حروفِ مقطعات",
      aboutEn: "The letters that open some surahs, read as the Qari reads them.",
      aboutUr: "وہ حروف جن سے کچھ سورتیں شروع ہوتی ہیں، جیسے قاری صاحب پڑھتے ہیں۔",
      items: openings,
    },
    {
      id: "short",
      en: "Short words",
      ur: "چھوٹے الفاظ",
      aboutEn: "Words of two or three letters: read the letters together with their marks.",
      aboutUr: "دو یا تین حرفوں کے الفاظ: حرکات کے ساتھ ملا کر پڑھیں۔",
      items: short,
    },
    {
      id: "longer",
      en: "Longer words",
      ur: "لمبے الفاظ",
      aboutEn: "Words of four to six letters from the last surahs of the Quran.",
      aboutUr: "قرآن کی آخری سورتوں سے چار سے چھ حرفوں کے الفاظ۔",
      items: longer,
    },
    {
      id: "fatiha",
      en: "Al-Fatiha, word by word",
      ur: "سورۃ الفاتحہ، لفظ بہ لفظ",
      aboutEn: "Read the whole surah one word at a time after the Qari.",
      aboutUr: "قاری صاحب کے بعد پوری سورت ایک ایک لفظ کر کے پڑھیں۔",
      items: fatiha,
    },
    {
      id: "ikhlas",
      en: "Al-Ikhlas, word by word",
      ur: "سورۃ الاخلاص، لفظ بہ لفظ",
      aboutEn: "Read the whole surah one word at a time after the Qari.",
      aboutUr: "قاری صاحب کے بعد پوری سورت ایک ایک لفظ کر کے پڑھیں۔",
      items: ikhlas,
    },
  ];
  return lessons.filter((l) => l.items.length > 0).map((l, i) => ({ ...l, number: i + 1 }));
}

/** All lessons. Cached at most 7 days (Quran Foundation Developer Terms); kept in Redis so a visit is one read. */
export async function getQaidaLessons(): Promise<QaidaLesson[]> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);
  return cached("dio:v2:qaida-lessons", QF_CACHE_LIFE.revalidate, loadLessons);
}
