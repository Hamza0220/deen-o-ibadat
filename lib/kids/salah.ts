/**
 * The prayer for children, built only from hadith (Hamza's choice, 8 Dec): the order of the steps comes from
 * Sahih al-Bukhari 757 (the Prophet ﷺ teaching a man how to pray) and 789 (a takbir with every movement), and
 * every word said in a step comes from its own hadith.
 *
 * Nothing religious is typed here. Each text is picked from the Hadith API by position:
 * - `segments` are «…» quotes of the Urdu edition, where the editors put the Arabic words that are said.
 *   The server then finds the same words, fully voweled, in the Arabic edition (see salah-content.ts).
 * - `meaning` names where the Urdu edition itself explains those words, when it does.
 * Step names and short lines are interface words. Finer details (hands, number of rak'ahs) are left to parents
 * and teachers, as agreed. Safe for client and server.
 */

export type HadithRef = { collection: "bukhari" | "tirmidhi" | "abudawud" | "nasai"; number: number };

export type Posture = "takbir" | "qiyam" | "ruku" | "qawmah" | "sajdah" | "jalsah" | "tashahhud" | "salam";

export type DhikrId = "sana" | "ruku" | "qawmah" | "sajdah" | "jalsah" | "tashahhud" | "durood" | "dua" | "salam";

/** Where the Urdu edition gives the meaning, after its «…» quote number `after` */
export type MeaningRule = {
  ref: HadithRef;
  after: number;
  /** "quote": the next ”…“ quote. "next-segment": up to the next «. "end": to the end. "sentences": `count` sentences. */
  until: "quote" | "next-segment" | "end" | "sentences";
  count?: number;
  /** Drop this many words from the end (where the narration goes on without a stop) */
  trimEndWords?: number;
  /** Add this many sentences from the very end of the text (where a meaning is split by a remark) */
  plusLastSentences?: number;
};

export type DhikrSpec = {
  id: DhikrId;
  en: string;
  ur: string;
  /** The words said: «…» quotes of the Urdu edition, voweled from the Arabic edition */
  arabic: { ref: HadithRef; segments: number[] };
  meaning?: MeaningRule;
};

export type SalahStep = {
  id: string;
  en: string;
  ur: string;
  posture: Posture;
  /** Words said in this step, in order */
  say: DhikrId[];
  /** The Quran is recited in this step (Bukhari 757: "recite what is easy for you of the Quran") */
  recite?: boolean;
  /** The hadith this step rests on */
  source: HadithRef;
};

const BUKHARI = (number: number): HadithRef => ({ collection: "bukhari", number });

/** The Prophet ﷺ teaches the steps (Bukhari 757) */
export const TEACHING = BUKHARI(757);
/** A takbir with every movement, and the words said on rising from ruku (Bukhari 789) */
export const MOVEMENTS = BUKHARI(789);

export const DHIKR: Record<DhikrId, DhikrSpec> = {
  sana: {
    id: "sana",
    en: "Opening praise (Sana)",
    ur: "ثناء",
    arabic: { ref: { collection: "abudawud", number: 776 }, segments: [0] },
    meaning: { ref: { collection: "abudawud", number: 775 }, after: 0, until: "next-segment", trimEndWords: 3 },
  },
  ruku: {
    id: "ruku",
    en: "In ruku",
    ur: "رکوع کی تسبیح",
    arabic: { ref: { collection: "nasai", number: 1046 }, segments: [0] },
  },
  qawmah: {
    id: "qawmah",
    en: "Rising from ruku",
    ur: "رکوع سے اٹھتے ہوئے",
    arabic: { ref: MOVEMENTS, segments: [0, 1] },
  },
  sajdah: {
    id: "sajdah",
    en: "In sajdah",
    ur: "سجدے کی تسبیح",
    arabic: { ref: { collection: "nasai", number: 1046 }, segments: [1] },
  },
  jalsah: {
    id: "jalsah",
    en: "Between the two sajdahs",
    ur: "دو سجدوں کے درمیان",
    arabic: { ref: { collection: "abudawud", number: 874 }, segments: [5] },
  },
  tashahhud: {
    id: "tashahhud",
    en: "Tashahhud",
    ur: "تشہد",
    arabic: { ref: BUKHARI(6265), segments: [0] },
    meaning: { ref: BUKHARI(831), after: 0, until: "sentences", count: 2, plusLastSentences: 1 },
  },
  durood: {
    id: "durood",
    en: "Durood (salawat on the Prophet ﷺ)",
    ur: "درود شریف",
    arabic: { ref: BUKHARI(6357), segments: [0] },
    meaning: { ref: BUKHARI(6357), after: 0, until: "quote" },
  },
  dua: {
    id: "dua",
    en: "Dua before salam",
    ur: "سلام سے پہلے دعا",
    arabic: { ref: BUKHARI(834), segments: [0] },
    meaning: { ref: BUKHARI(834), after: 0, until: "end" },
  },
  salam: {
    id: "salam",
    en: "Salam",
    ur: "سلام",
    arabic: { ref: { collection: "tirmidhi", number: 295 }, segments: [0] },
  },
};

/** The steps in order. The order follows Bukhari 757 and 789; each step names the hadith it rests on. */
export const SALAH_STEPS: readonly SalahStep[] = [
  { id: "takbir", en: "Takbir", ur: "تکبیر", posture: "takbir", say: [], source: TEACHING },
  { id: "qiyam", en: "Standing (Qiyam)", ur: "قیام", posture: "qiyam", say: ["sana"], recite: true, source: TEACHING },
  { id: "ruku", en: "Bowing (Ruku)", ur: "رکوع", posture: "ruku", say: ["ruku"], source: TEACHING },
  { id: "qawmah", en: "Standing up (Qawmah)", ur: "قومہ", posture: "qawmah", say: ["qawmah"], source: MOVEMENTS },
  { id: "sajdah", en: "Sajdah", ur: "سجدہ", posture: "sajdah", say: ["sajdah"], source: TEACHING },
  { id: "jalsah", en: "Sitting (Jalsah)", ur: "جلسہ", posture: "jalsah", say: ["jalsah"], source: TEACHING },
  { id: "sajdah-2", en: "Second sajdah", ur: "دوسرا سجدہ", posture: "sajdah", say: ["sajdah"], source: MOVEMENTS },
  {
    id: "tashahhud",
    en: "Sitting (Tashahhud)",
    ur: "قعدہ",
    posture: "tashahhud",
    say: ["tashahhud", "durood", "dua"],
    source: BUKHARI(6265),
  },
  { id: "salam", en: "Salam", ur: "سلام", posture: "salam", say: ["salam"], source: { collection: "tirmidhi", number: 295 } },
];

/** The order of the cards in the "Words of the prayer" stage */
export const DHIKR_ORDER: readonly DhikrId[] = ["sana", "ruku", "qawmah", "sajdah", "jalsah", "tashahhud", "durood", "dua", "salam"];

/** The step where a word is said (its first step) */
export function stepOf(id: DhikrId): SalahStep | undefined {
  return SALAH_STEPS.find((step) => step.say.includes(id));
}

export const COLLECTION_NAMES: Record<HadithRef["collection"], string> = {
  bukhari: "Sahih al-Bukhari",
  tirmidhi: "Jami' at-Tirmidhi",
  abudawud: "Sunan Abi Dawud",
  nasai: "Sunan an-Nasa'i",
};

export function refLabel(ref: HadithRef): string {
  return `${COLLECTION_NAMES[ref.collection]} ${ref.number}`;
}
