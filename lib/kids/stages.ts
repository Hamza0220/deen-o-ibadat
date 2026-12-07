/**
 * The stages of Noor World, from the very basics upward (see kids-world-plan.md). Every stage uses only short
 * ayat (nine words at most, checked against the source). References only: the text, translations, word
 * meanings and recitation are fetched from the source and shown unaltered. Titles, short lines and letter
 * names here are interface words, not religious text. Safe for client and server.
 */

export type StageIcon =
  | "bismillah"
  | "one"
  | "letters"
  | "fatiha"
  | "purpose"
  | "prophet"
  | "kindness"
  | "kawthar"
  | "asr"
  | "jannah"
  | "nas"
  | "falaq";

export type Stage = {
  id: string;
  /** 1-based position on the path; stages open one after another */
  number: number;
  en: string;
  ur: string;
  /** One short line under the title */
  lineEn: string;
  lineUr: string;
  icon: StageIcon;
  /** Clay colour of the stage medallion */
  hue: string;
  /** "ayat": listen, translation, words, quiz. "letters": the Arabic letters. */
  kind: "ayat" | "letters";
  /** Ayah keys, in order (empty for the letters stage) */
  ayat: string[];
  /** Ayah used for the Words card and the quiz */
  practice?: string;
};

const SURAH_LINE = { lineEn: "Learn this short surah", lineUr: "یہ چھوٹی سورت یاد کریں" };

export const STAGES: readonly Stage[] = [
  {
    id: "bismillah",
    number: 1,
    en: "Bismillah",
    ur: "بسم اللہ",
    lineEn: "Start everything with Allah's name",
    lineUr: "ہر کام اللہ کے نام سے",
    icon: "bismillah",
    hue: "#f5c451",
    kind: "ayat",
    ayat: ["1:1"],
    practice: "1:1",
  },
  {
    id: "allah-is-one",
    number: 2,
    en: "Allah is One",
    ur: "اللہ ایک ہے",
    lineEn: "Who is Allah?",
    lineUr: "اللہ کون ہے؟",
    icon: "one",
    hue: "#8fa8ff",
    kind: "ayat",
    ayat: ["112:1", "112:2", "112:3", "112:4"],
    practice: "112:1",
  },
  {
    id: "letters",
    number: 3,
    en: "Arabic letters",
    ur: "عربی حروف",
    lineEn: "Alif, Ba, Ta: the letters of the Quran",
    lineUr: "الف، با، تا: قرآن کے حروف",
    icon: "letters",
    hue: "#f39bb0",
    kind: "letters",
    ayat: [],
  },
  {
    id: "al-fatiha",
    number: 4,
    en: "Surah Al-Fatiha",
    ur: "سورۃ الفاتحہ",
    lineEn: "The first surah of the Quran",
    lineUr: "قرآن کی پہلی سورت",
    icon: "fatiha",
    hue: "#ffd86b",
    kind: "ayat",
    ayat: ["1:1", "1:2", "1:3", "1:4", "1:5", "1:6", "1:7"],
    practice: "1:2",
  },
  {
    id: "why-are-we-here",
    number: 5,
    en: "Why are we here?",
    ur: "ہم دنیا میں کیوں آئے؟",
    lineEn: "Our purpose",
    lineUr: "ہماری زندگی کا مقصد",
    icon: "purpose",
    hue: "#3cc6b4",
    kind: "ayat",
    ayat: ["51:56"],
    practice: "51:56",
  },
  {
    id: "our-prophet",
    number: 6,
    en: "Our Prophet ﷺ",
    ur: "ہمارے نبی ﷺ",
    lineEn: "Muhammad ﷺ, a mercy for all",
    lineUr: "حضرت محمد ﷺ، سب کے لیے رحمت",
    icon: "prophet",
    hue: "#5fd3a0",
    kind: "ayat",
    ayat: ["21:107", "68:4"],
    practice: "21:107",
  },
  {
    id: "kindness",
    number: 7,
    en: "Be kind",
    ur: "نیکی اور مہربانی",
    lineEn: "Care for orphans and those who ask",
    lineUr: "یتیم اور مانگنے والے کا خیال",
    icon: "kindness",
    hue: "#ffb86b",
    kind: "ayat",
    ayat: ["93:9", "93:10"],
    practice: "93:9",
  },
  {
    id: "al-kawthar",
    number: 8,
    en: "Surah Al-Kawthar",
    ur: "سورۃ الکوثر",
    ...SURAH_LINE,
    icon: "kawthar",
    hue: "#7fd3ff",
    kind: "ayat",
    ayat: ["108:1", "108:2", "108:3"],
    practice: "108:1",
  },
  {
    id: "al-asr",
    number: 9,
    en: "Surah Al-Asr",
    ur: "سورۃ العصر",
    ...SURAH_LINE,
    icon: "asr",
    hue: "#c9a7ff",
    kind: "ayat",
    ayat: ["103:1", "103:2", "103:3"],
    practice: "103:2",
  },
  {
    id: "jannah",
    number: 10,
    en: "Jannah",
    ur: "جنت",
    lineEn: "What Allah promises the good",
    lineUr: "نیک لوگوں سے اللہ کا وعدہ",
    icon: "jannah",
    hue: "#66e0c2",
    kind: "ayat",
    ayat: ["88:10", "55:46"],
    practice: "88:10",
  },
  {
    id: "an-nas",
    number: 11,
    en: "Surah An-Nas",
    ur: "سورۃ الناس",
    ...SURAH_LINE,
    icon: "nas",
    hue: "#9fd4ff",
    kind: "ayat",
    ayat: ["114:1", "114:2", "114:3", "114:4", "114:5", "114:6"],
    practice: "114:1",
  },
  {
    id: "al-falaq",
    number: 12,
    en: "Surah Al-Falaq",
    ur: "سورۃ الفلق",
    ...SURAH_LINE,
    icon: "falaq",
    hue: "#ff9e7a",
    kind: "ayat",
    ayat: ["113:1", "113:2", "113:3", "113:4", "113:5"],
    practice: "113:1",
  },
];

export function getStage(id: string): Stage | undefined {
  return STAGES.find((stage) => stage.id === id);
}

export function nextStage(id: string): Stage | undefined {
  const index = STAGES.findIndex((stage) => stage.id === id);
  return index >= 0 ? STAGES[index + 1] : undefined;
}

/** Stages open one after another: the first is always open, each next one once the one before is finished. */
export function isUnlocked(stage: Stage, done: ReadonlySet<string>): boolean {
  if (stage.number === 1) return true;
  const before = STAGES[stage.number - 2];
  return done.has(before.id) || done.has(stage.id);
}

/** The Arabic letters in the order of a first reading book, with their names (interface words). */
export const LETTERS: readonly { char: string; en: string; ur: string }[] = [
  { char: "ا", en: "Alif", ur: "الف" },
  { char: "ب", en: "Ba", ur: "با" },
  { char: "ت", en: "Ta", ur: "تا" },
  { char: "ث", en: "Tha", ur: "ثا" },
  { char: "ج", en: "Jeem", ur: "جیم" },
  { char: "ح", en: "Ha", ur: "حا" },
  { char: "خ", en: "Kha", ur: "خا" },
  { char: "د", en: "Dal", ur: "دال" },
  { char: "ذ", en: "Dhal", ur: "ذال" },
  { char: "ر", en: "Ra", ur: "را" },
  { char: "ز", en: "Zay", ur: "زا" },
  { char: "س", en: "Seen", ur: "سین" },
  { char: "ش", en: "Sheen", ur: "شین" },
  { char: "ص", en: "Sad", ur: "صاد" },
  { char: "ض", en: "Dad", ur: "ضاد" },
  { char: "ط", en: "Taa", ur: "طا" },
  { char: "ظ", en: "Dhaa", ur: "ظا" },
  { char: "ع", en: "Ain", ur: "عین" },
  { char: "غ", en: "Ghain", ur: "غین" },
  { char: "ف", en: "Fa", ur: "فا" },
  { char: "ق", en: "Qaf", ur: "قاف" },
  { char: "ك", en: "Kaf", ur: "کاف" },
  { char: "ل", en: "Lam", ur: "لام" },
  { char: "م", en: "Meem", ur: "میم" },
  { char: "ن", en: "Noon", ur: "نون" },
  { char: "و", en: "Waw", ur: "واؤ" },
  { char: "ه", en: "Ha", ur: "ہا" },
  { char: "ء", en: "Hamza", ur: "ہمزہ" },
  { char: "ي", en: "Ya", ur: "یا" },
];

/** The fourteen letters that open surahs (al-huruf al-muqatta'at), often called the Noorani letters. */
export const NOORANI = new Set(["ا", "ح", "ر", "س", "ص", "ط", "ع", "ق", "ك", "ل", "م", "ن", "ه", "ي"]);

/** Ayat whose first word is a group of opening letters; the reciter's voice teaches how they sound. */
export const NOORANI_AYAT = ["38:1", "50:1", "68:1", "20:1", "36:1", "40:1", "2:1", "10:1", "27:1", "19:1"] as const;

/** Single-letter openings, used for the "which letter did you hear?" question */
export const SINGLE_LETTER_AYAT = ["38:1", "50:1", "68:1"] as const;
