import "server-only";
import indopak13 from "@/data/mushaf/indopak-13-taj.json";

/**
 * Mushaf layouts that Quran Foundation does not serve, taken from the
 * Quranic Universal Library (QUL, qul.tarteel.ai). The JSON (built by
 * scripts/build-qul-layout.py) holds only which words sit on which line, as
 * "surah:ayah:word" locations. It has no Quran text: the words themselves
 * come from the Quran Foundation API, as for every other layout.
 */

export type QulLine =
  | ["n", number, number, number] // surah name: line, centered, surah
  | ["b", number, number] // bismillah: line, centered
  | ["a", number, number, string, string]; // ayat: line, centered, first word, last word

export type QulLayout = {
  name: string;
  source: string;
  pages: number;
  lines: number;
  pageLines: QulLine[][];
  /** QUL word count (with the ayah-end marker) of each ayah, by surah */
  verseWords: Record<string, number[]>;
};

const LAYOUTS: Record<string, QulLayout> = {
  "indopak-13": indopak13 as unknown as QulLayout,
};

export function getQulLayout(key: string): QulLayout | undefined {
  return LAYOUTS[key];
}

/** "2:5:3" -> { surah: 2, ayah: 5, word: 3 } */
export function parseLocation(location: string) {
  const [surah, ayah, word] = location.split(":").map(Number);
  return { surah, ayah, word };
}

/** Every ayah key from one location to another, in mushaf order (may cross surahs). */
export function versesBetween(layout: QulLayout, from: string, to: string): string[] {
  const a = parseLocation(from);
  const b = parseLocation(to);
  const keys: string[] = [];
  let surah = a.surah;
  let ayah = a.ayah;
  while (surah < b.surah || (surah === b.surah && ayah <= b.ayah)) {
    keys.push(`${surah}:${ayah}`);
    ayah++;
    if (ayah > (layout.verseWords[String(surah)]?.length ?? 0)) {
      surah++;
      ayah = 1;
    }
  }
  return keys;
}

const mappingCache = new Map<QulLayout, { page_number: number; verse_mapping: Record<string, string> }[]>();

/** For each page, the ayat on it as { surah: "from-to" }, the same shape as the Quran Foundation /pages endpoint. */
export function qulPageMappings(layout: QulLayout) {
  const cached = mappingCache.get(layout);
  if (cached) return cached;
  const pages = layout.pageLines.map((lines, index) => {
    const ranges = new Map<number, [number, number]>();
    for (const line of lines) {
      if (line[0] !== "a") continue;
      for (const key of versesBetween(layout, line[3], line[4])) {
        const [surah, ayah] = key.split(":").map(Number);
        const range = ranges.get(surah);
        ranges.set(surah, range ? [Math.min(range[0], ayah), Math.max(range[1], ayah)] : [ayah, ayah]);
      }
    }
    const verse_mapping = Object.fromEntries(
      [...ranges.entries()].map(([surah, [from, to]]) => [String(surah), from === to ? `${from}` : `${from}-${to}`]),
    );
    return { page_number: index + 1, verse_mapping };
  });
  mappingCache.set(layout, pages);
  return pages;
}
