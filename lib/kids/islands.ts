/**
 * The islands of Noor World (see kids-world-plan.md). References only: every
 * ayah and hadith is fetched from its source and shown unaltered. The titles
 * and short lines here are interface words, not religious text.
 * Safe for client and server.
 */

export type SourceRef = { kind: "ayah"; key: string } | { kind: "hadith"; collection: "bukhari"; n: number };

export type Landmark =
  | "door"
  | "dome"
  | "tower"
  | "pillars"
  | "trees"
  | "mountain"
  | "green-dome"
  | "village"
  | "book"
  | "garden"
  | "lighthouse"
  | "tent";

export type Island = {
  id: string;
  en: string;
  ur: string;
  /** One short line under the title: what the child will find there */
  lineEn: string;
  lineUr: string;
  landmark: Landmark;
  /** Clay colour of the island */
  hue: string;
  sources: SourceRef[];
  /** Ayah used for the Words card and the quiz */
  practice?: string;
  /** Built and open; the others show "coming soon" */
  ready: boolean;
};

const ayah = (key: string): SourceRef => ({ kind: "ayah", key });
const bukhari = (n: number): SourceRef => ({ kind: "hadith", collection: "bukhari", n });

export const ISLANDS: readonly Island[] = [
  {
    id: "gate-of-noor",
    en: "Gate of Noor",
    ur: "نور کا دروازہ",
    lineEn: "From darkness into light",
    lineUr: "اندھیروں سے روشنی کی طرف",
    landmark: "door",
    hue: "#f5c451",
    sources: [ayah("14:1"), ayah("2:257")],
    practice: "14:1",
    ready: true,
  },
  {
    id: "allah-is-one",
    en: "Allah is One",
    ur: "اللہ ایک ہے",
    lineEn: "Who is Allah?",
    lineUr: "اللہ کون ہے؟",
    landmark: "dome",
    hue: "#8fa8ff",
    sources: [ayah("112:1"), ayah("112:2"), ayah("112:3"), ayah("112:4")],
    practice: "112:1",
    ready: true,
  },
  {
    id: "why-are-we-here",
    en: "Why are we here?",
    ur: "ہم دنیا میں کیوں آئے؟",
    lineEn: "Our purpose",
    lineUr: "ہماری زندگی کا مقصد",
    landmark: "tower",
    hue: "#3cc6b4",
    sources: [ayah("51:56")],
    practice: "51:56",
    ready: true,
  },
  {
    id: "five-pillars",
    en: "Five Pillars Palace",
    ur: "اسلام کے پانچ ستون",
    lineEn: "What Islam is built on",
    lineUr: "اسلام کی بنیاد",
    landmark: "pillars",
    hue: "#f39bb0",
    sources: [bukhari(8)],
    ready: false,
  },
  {
    id: "garden-of-iman",
    en: "Garden of Iman",
    ur: "ایمان کا باغ",
    lineEn: "What we believe",
    lineUr: "ہم کن باتوں پر ایمان لاتے ہیں",
    landmark: "trees",
    hue: "#7dd87d",
    sources: [bukhari(50)],
    ready: false,
  },
  {
    id: "prophets-mountain",
    en: "Prophets' Mountain",
    ur: "انبیاء کا پہاڑ",
    lineEn: "The prophets of Allah",
    lineUr: "اللہ کے نبی",
    landmark: "mountain",
    hue: "#c9a7ff",
    sources: [ayah("6:83"), ayah("6:84"), ayah("6:85"), ayah("6:86"), ayah("4:163")],
    ready: false,
  },
  {
    id: "last-prophet",
    en: "The Last Prophet ﷺ",
    ur: "آخری نبی ﷺ",
    lineEn: "Muhammad ﷺ",
    lineUr: "حضرت محمد ﷺ",
    landmark: "green-dome",
    hue: "#5fd3a0",
    sources: [ayah("33:40"), ayah("21:107"), ayah("68:4")],
    ready: false,
  },
  {
    id: "kindness-village",
    en: "Kindness Village",
    ur: "نیکی کی بستی",
    lineEn: "Be a help to people",
    lineUr: "لوگوں کے کام آئیں",
    landmark: "village",
    hue: "#ffb86b",
    sources: [ayah("2:83"), ayah("49:13"), bukhari(13)],
    practice: "49:13",
    ready: true,
  },
  {
    id: "quran-garden",
    en: "Quran Garden",
    ur: "قرآن کا باغ",
    lineEn: "Listen and learn surahs",
    lineUr: "سورتیں سنیں اور یاد کریں",
    landmark: "book",
    hue: "#ffd86b",
    sources: [],
    ready: false,
  },
  {
    id: "gardens-of-jannah",
    en: "Gardens of Jannah",
    ur: "جنت کے باغ",
    lineEn: "What Allah promises the good",
    lineUr: "نیک لوگوں سے اللہ کا وعدہ",
    landmark: "garden",
    hue: "#66e0c2",
    sources: [ayah("3:133"), ayah("47:15"), ayah("98:7"), ayah("98:8")],
    ready: false,
  },
  {
    id: "lighthouse-of-warning",
    en: "Lighthouse of Warning",
    ur: "خبرداری کا مینار",
    lineEn: "Stay safe, and never lose hope",
    lineUr: "بچیں، اور کبھی نا امید نہ ہوں",
    landmark: "lighthouse",
    hue: "#ff8f7a",
    sources: [ayah("66:6"), ayah("39:53")],
    ready: false,
  },
  {
    id: "dua-tent",
    en: "Dua Tent",
    ur: "دعاؤں کا خیمہ",
    lineEn: "Little duas for every day",
    lineUr: "روز کی چھوٹی دعائیں",
    landmark: "tent",
    hue: "#9fd4ff",
    sources: [],
    ready: false,
  },
];

export function getIsland(id: string): Island | undefined {
  return ISLANDS.find((island) => island.id === id);
}

/** The next open island on the path after this one (for "Next island"). */
export function nextIsland(id: string): Island | undefined {
  const index = ISLANDS.findIndex((island) => island.id === id);
  return ISLANDS.slice(index + 1).find((island) => island.ready);
}
