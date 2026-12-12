import type { HadithCollection } from "@/lib/hadith";

/**
 * Daily adhkar: only hadith that were checked against the Hadith API (text and grading read from the source),
 * listed by collection and number. Nothing here is written by us: the Arabic, Urdu, English and the gradings come
 * from the source and are shown unaltered. Titles and descriptions are interface words only.
 *
 * Left out on purpose: narrations the named scholars grade weak or fabricated, and Sahih Muslim (its numbering in the
 * Hadith API differs from sunnah.com, so a number could point to the wrong hadith).
 */

export type AdhkarRef = { collection: HadithCollection; number: number };

export type AdhkarGroup = {
  id: string;
  en: string;
  ur: string;
  /** One line saying what the group is (interface words, not a ruling) */
  note: string;
  /** Words the search box also matches */
  keywords: string[];
  refs: AdhkarRef[];
  color: string;
};

export const ADHKAR_GROUPS: AdhkarGroup[] = [
  {
    id: "morning-evening",
    en: "Morning and evening",
    ur: "صبح اور شام کے اذکار",
    note: "Supplications the Prophet (peace be upon him) taught for the start and the end of the day.",
    keywords: ["subah", "shaam", "sabah", "morning", "evening", "asbahna", "istighfar", "protection", "mu'awwidhat"],
    color: "#3d2f72",
    refs: [
      { collection: "tirmidhi", number: 3391 },
      { collection: "abudawud", number: 5088 },
      { collection: "abudawud", number: 5074 },
      { collection: "bukhari", number: 6306 },
      { collection: "abudawud", number: 5082 },
    ],
  },
  {
    id: "after-prayer",
    en: "After the prayer",
    ur: "نماز کے بعد کے اذکار",
    note: "What is said after the obligatory prayer: tasbih, forgiveness, and the last two surahs.",
    keywords: ["namaz", "salah", "salat", "after", "tasbih", "subhanallah", "alhamdulillah", "allahu akbar", "salam"],
    color: "#1f9d6b",
    refs: [
      { collection: "bukhari", number: 843 },
      { collection: "bukhari", number: 844 },
      { collection: "nasai", number: 1337 },
      { collection: "abudawud", number: 1507 },
      { collection: "abudawud", number: 1523 },
    ],
  },
  {
    id: "qunoot",
    en: "Dua al-Qunoot (Witr)",
    ur: "دعائے قنوت (وتر)",
    note: "The words the Prophet (peace be upon him) taught his grandson al-Hasan for the Witr prayer.",
    keywords: ["qunut", "qunoot", "witr", "vitr", "taraweeh", "hasan", "ihdini"],
    color: "#d9962b",
    refs: [
      { collection: "abudawud", number: 1425 },
      { collection: "nasai", number: 1745 },
      { collection: "ibnmajah", number: 1178 },
    ],
  },
];
