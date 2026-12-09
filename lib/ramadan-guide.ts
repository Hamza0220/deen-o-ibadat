/**
 * Structure for the Ramadan nights guide (/nights): the three tens of Ramadan, the odd nights of the last ten, and
 * the night of the middle of Sha'ban. Only labels, colours and which source to show are written here (interface
 * words). Every ayah and hadith is fetched from its source and shown unaltered; the page says plainly which are
 * strong and which are graded weak. Safe for client and server.
 */

export type Ashra = {
  id: "first" | "second" | "third";
  /** Ramadan nights/days covered, inclusive */
  from: number;
  to: number;
  en: string;
  ur: string;
  /** A short interface line: what this ten is known for, no ruling */
  themeEn: string;
  themeUr: string;
  /** One palette shared by the cards, the grid and the badges */
  color: { solid: string; soft: string; ink: string; glow: string };
  /** Ayat of the Quran that are duas fitting the theme, shown unaltered from Quran Foundation */
  ayat: string[];
};

export const ASHRAS: readonly Ashra[] = [
  {
    id: "first",
    from: 1,
    to: 10,
    en: "First ten: Mercy",
    ur: "پہلا عشرہ: رحمت",
    themeEn: "Ask for Allah's mercy",
    themeUr: "اللہ کی رحمت مانگیں",
    color: { solid: "#1f9d6b", soft: "#d9f3e6", ink: "#0b4a32", glow: "rgba(31,157,107,0.35)" },
    ayat: ["23:118", "7:23"],
  },
  {
    id: "second",
    from: 11,
    to: 20,
    en: "Middle ten: Forgiveness",
    ur: "دوسرا عشرہ: مغفرت",
    themeEn: "Ask for forgiveness",
    themeUr: "مغفرت مانگیں",
    color: { solid: "#d9962b", soft: "#fbebc8", ink: "#5c3a05", glow: "rgba(217,150,43,0.38)" },
    ayat: ["3:147", "14:41"],
  },
  {
    id: "third",
    from: 21,
    to: 30,
    en: "Last ten: Freedom from the Fire",
    ur: "تیسرا عشرہ: جہنم سے نجات",
    themeEn: "Ask to be saved from the Fire",
    themeUr: "جہنم سے پناہ مانگیں",
    color: { solid: "#7a4fd1", soft: "#e8dcfb", ink: "#2e1566", glow: "rgba(122,79,209,0.38)" },
    ayat: ["2:201", "3:191", "25:65"],
  },
];

export function ashraOf(night: number): Ashra {
  return ASHRAS.find((a) => night >= a.from && night <= a.to) ?? ASHRAS[2];
}

/** The odd nights of the last ten, where Laylat al-Qadr is to be sought (Sahih al-Bukhari 2017) */
export const ODD_NIGHTS = [21, 23, 25, 27, 29] as const;

/** The dua for Laylat al-Qadr: Jami' at-Tirmidhi 3513 and Sunan Ibn Majah 3850, shown with their gradings */
export const QADR_DUA = [
  { collection: "tirmidhi", number: 3513 },
  { collection: "ibnmajah", number: 3850 },
] as const;

/** Hadith on the virtue and the seeking of the night */
export const QADR_HADITH = [
  { collection: "bukhari", number: 2017 },
  { collection: "bukhari", number: 1901 },
  { collection: "bukhari", number: 2024 },
] as const;

/** Sha'ban's middle night: the narrations are shown with their gradings and the scholars' words, not as a ruling */
export const SHABAN_HADITH = [
  { collection: "ibnmajah", number: 1388 },
  { collection: "tirmidhi", number: 739 },
] as const;

/** I'tikaf: the Prophet's practice and its rules, each from its source */
export const ITIKAF_HADITH = [
  { collection: "bukhari", number: 2025 },
  { collection: "bukhari", number: 2044 },
  { collection: "bukhari", number: 2041 },
  { collection: "abudawud", number: 2473 },
  { collection: "ibnmajah", number: 1781 },
] as const;

/** The ayah of I'tikaf (2:187 ends with the mention of staying in the mosques) */
export const ITIKAF_AYAH = "2:187";

/** Night n of Ramadan begins at sunset of start + n - 1 (night 1 is the evening before the first fast). */
export function nightEvening(firstNight: Date, night: number): Date {
  return new Date(firstNight.getTime() + (night - 1) * 86_400_000);
}
