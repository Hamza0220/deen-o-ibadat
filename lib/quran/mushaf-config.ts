/**
 * Mushaf layouts available in the reader. Text and fonts come from
 * Quran Foundation (IDs and URLs from their font-rendering docs:
 * https://api-docs.quran.foundation/docs/tutorials/fonts/font-rendering).
 * Page layouts come from Quran Foundation too, except the IndoPak 13-line
 * layout, which comes from the Quranic Universal Library (layoutSource "qul").
 * Page and line counts were checked against the API on 7 Dec 2026.
 *
 * Safe for client and server: contains no secrets.
 */

export type MushafKey =
  | "indopak-16"
  | "indopak-13"
  | "indopak-15"
  | "madani"
  | "madani-tajweed"
  | "madani-classic"
  | "uthmani";

export type TextField = "code_v2" | "code_v1" | "text_qpc_hafs" | "text_indopak_nastaleeq";

export type MushafFont =
  | { type: "per-page"; version: "v1" | "v2" | "v4" } // QCF glyph fonts, one file per page
  | { type: "single"; family: "indopak" | "uthmani" };

export type MushafConfig = {
  key: MushafKey;
  /** Quran Foundation `mushaf` parameter (for QUL layouts: the QF mushaf of the same script, used for word data only) */
  id: number;
  /** Where the page and line layout comes from. Default: Quran Foundation. */
  layoutSource?: "qul";
  name: string;
  description: string;
  pages: number;
  lines: number;
  field: TextField;
  font: MushafFont;
  /** Font size as a share of the page width. Tuned on 7 Dec by measuring line fill (longest lines ~93-95%). */
  scale: number;
};

export const MUSHAFS: MushafConfig[] = [
  {
    key: "indopak-16",
    id: 7,
    name: "IndoPak 16-line",
    description: "The 16-line mushaf most common in Pakistan and India.",
    pages: 548,
    lines: 16,
    field: "text_indopak_nastaleeq",
    font: { type: "single", family: "indopak" },
    scale: 5.3,
  },
  {
    key: "indopak-13",
    id: 7,
    layoutSource: "qul",
    name: "IndoPak 13-line",
    description: "The 13-line Taj Company mushaf, with larger text. Layout from the Quranic Universal Library.",
    pages: 847,
    lines: 13,
    field: "text_indopak_nastaleeq",
    font: { type: "single", family: "indopak" },
    scale: 6.4,
  },
  {
    key: "indopak-15",
    id: 6,
    name: "IndoPak 15-line",
    description: "IndoPak script in a 15-line layout.",
    pages: 610,
    lines: 15,
    field: "text_indopak_nastaleeq",
    font: { type: "single", family: "indopak" },
    scale: 5.55,
  },
  {
    key: "madani",
    id: 1,
    name: "Madani 15-line",
    description: "The Madinah mushaf, rendered with the King Fahd Complex page fonts (QCF V2).",
    pages: 604,
    lines: 15,
    field: "code_v2",
    font: { type: "per-page", version: "v2" },
    scale: 5.95,
  },
  {
    key: "madani-tajweed",
    id: 19,
    name: "Madani Tajweed",
    description: "The Madinah mushaf with colour-coded tajweed rules.",
    pages: 604,
    lines: 15,
    field: "code_v2",
    font: { type: "per-page", version: "v4" },
    scale: 5.9,
  },
  {
    key: "madani-classic",
    id: 2,
    name: "Madani Classic",
    description: "The older Madinah mushaf typeface (QCF V1).",
    pages: 604,
    lines: 15,
    field: "code_v1",
    font: { type: "per-page", version: "v1" },
    scale: 6.6,
  },
  {
    key: "uthmani",
    id: 5,
    name: "Uthmani Hafs",
    description: "Uthmani script with the Uthmanic Hafs font, in the Madinah 15-line layout.",
    pages: 604,
    lines: 15,
    field: "text_qpc_hafs",
    font: { type: "single", family: "uthmani" },
    scale: 4.95,
  },
];

export const DEFAULT_MUSHAF: MushafKey = "indopak-16";

export function getMushafConfig(key: string): MushafConfig | undefined {
  return MUSHAFS.find((m) => m.key === key);
}

const CDN = "https://verses.quran.foundation/fonts/quran/hafs";

export const FONT_URLS = {
  page: (version: "v1" | "v2" | "v4", page: number) =>
    version === "v4" ? `${CDN}/v4/colrv1/woff2/p${page}.woff2` : `${CDN}/${version}/woff2/p${page}.woff2`,
  indopak: `${CDN}/nastaleeq/indopak/indopak-nastaleeq-waqf-lazim-v4.2.1.woff2`,
  uthmani: `${CDN}/uthmanic_hafs/UthmanicHafs1Ver18.woff2`,
} as const;
