/**
 * The stages of Noor World, from the very basics upward (see kids-world-plan.md). Five kinds of stage:
 * - ayat: short ayat (nine words at most, checked against the source), listen and understand
 * - letters: the Arabic letters, from the opening letters of surahs
 * - qirat: recite after the Qari, with Quran Foundation's tajweed colours (lib/kids/tajweed.ts)
 * - salah-steps / salah-words: how to pray and the words of the prayer, quoted from the hadith (lib/kids/salah.ts)
 * References only: the text, translations, word meanings, hadith and recitation are fetched from the source and
 * shown unaltered. Titles, short lines and letter names here are interface words, not religious text. Stage
 * numbers come from the order of PATH. Safe for client and server.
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
  | "falaq"
  | "recite"
  | "salah-steps"
  | "salah-words";

/**
 * "ayat": listen, translation, words, quiz. "letters": the Arabic letters. "qirat": recite after the Qari
 * (repeat, slower, your turn) with tajweed colours. "salah-steps" and "salah-words": the prayer, from hadith.
 */
export type StageKind = "ayat" | "letters" | "qirat" | "salah-steps" | "salah-words";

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
  kind: StageKind;
  /** Ayah keys, in order (empty for the letters and prayer stages) */
  ayat: string[];
  /** Ayah used for the Words card and the quiz */
  practice?: string;
};

const SURAH_LINE = { lineEn: "Learn this short surah", lineUr: "یہ چھوٹی سورت یاد کریں" };

type StageDraft = Omit<Stage, "number">;

const PATH: readonly StageDraft[] = [
  {
    id: "bismillah",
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
    id: "recite-ikhlas",
    en: "Recite with the Qari",
    ur: "قاری کے ساتھ پڑھیں",
    lineEn: "Surah Al-Ikhlas, ayah by ayah, at your own pace",
    lineUr: "سورۃ الاخلاص، آیت بہ آیت، آہستہ آہستہ",
    icon: "recite",
    hue: "#7fe0c8",
    kind: "qirat",
    ayat: ["112:1", "112:2", "112:3", "112:4"],
  },
  {
    id: "al-fatiha",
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
    id: "recite-fatiha",
    en: "Recite Al-Fatiha",
    ur: "سورۃ الفاتحہ کی تلاوت",
    lineEn: "Repeat after the Qari until it feels easy",
    lineUr: "قاری صاحب کے بعد دہرائیں، یہاں تک کہ آسان ہو جائے",
    icon: "recite",
    hue: "#ffcf7a",
    kind: "qirat",
    ayat: ["1:1", "1:2", "1:3", "1:4", "1:5", "1:6", "1:7"],
  },
  {
    id: "why-are-we-here",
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
    id: "how-to-pray",
    en: "How to pray",
    ur: "نماز کا طریقہ",
    lineEn: "The steps of salah, as the Prophet ﷺ taught",
    lineUr: "نماز کے مراحل، جیسے نبی ﷺ نے سکھائے",
    icon: "salah-steps",
    hue: "#9fe3a8",
    kind: "salah-steps",
    ayat: [],
  },
  {
    id: "words-of-prayer",
    en: "Words of the prayer",
    ur: "نماز کے کلمات",
    lineEn: "What we say in each step, and what it means",
    lineUr: "ہر مرحلے میں کیا پڑھتے ہیں اور اس کا مطلب",
    icon: "salah-words",
    hue: "#b8c6ff",
    kind: "salah-words",
    ayat: [],
  },
  {
    id: "our-prophet",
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

/** Every stage with its place on the path (1-based), in the order of PATH. */
export const STAGES: readonly Stage[] = PATH.map((stage, index) => ({ ...stage, number: index + 1 }));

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

/**
 * A person reading each letter's name aloud: one file per letter at public/audio/letters/01.mp3 (Alif) … 29.mp3
 * (Ya), in the order of LETTERS. Never text-to-speech. Set to null to fall back to the Qari's voice only.
 * The files are Ruaa GHAREEB's recordings on Wikimedia Commons (CC BY-SA 4.0), in the trimmed MP3 copies made by
 * AmalKit (amalkit.com/arabic-alphabet), shared under the same licence. Credited in CREDITS.md and on /about.
 */
export const LETTER_VOICE: { by: string; licence: string; source: string } | null = {
  by: "Ruaa GHAREEB",
  licence: "CC BY-SA 4.0",
  source: "https://commons.wikimedia.org/wiki/Special:ListFiles/Ruaa_GHAREEB",
};

/** Where the recorded name of LETTERS[index] lives */
export function letterVoiceUrl(index: number): string {
  return `/audio/letters/${String(index + 1).padStart(2, "0")}.mp3`;
}

/** Ayat whose first word is a group of opening letters; the reciter's voice teaches how they sound. */
export const NOORANI_AYAT = ["38:1", "50:1", "68:1", "20:1", "36:1", "40:1", "2:1", "10:1", "27:1", "19:1"] as const;

/** Single-letter openings, used for the "which letter did you hear?" question */
export const SINGLE_LETTER_AYAT = ["38:1", "50:1", "68:1"] as const;
