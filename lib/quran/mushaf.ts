import "server-only";
import { cacheLife } from "next/cache";
import { QF_CACHE_LIFE, quranGet } from "./api";
import { getMushafConfig, type MushafConfig, type MushafKey } from "./mushaf-config";
import { getQulLayout, parseLocation, qulPageMappings, versesBetween, type QulLayout } from "./qul-layout";
import { getChapters, getJuzs, getRukus, type Chapter, type Ruku } from "./structure";
import { TRANSLATIONS, translationText } from "./verses";

/**
 * Mushaf pages built line by line from the Quran Foundation API.
 * Words already come in mushaf order; we only group them by line_number.
 * Surah names and the bismillah are not in the word data, so they are added
 * in the empty "heading" lines, as the Quran Foundation docs describe.
 */

export type MushafWord = {
  /** Text in the layout's field (glyph codes for QCF, Unicode otherwise) */
  text: string;
  /** For QCF layouts, verse-end markers are drawn with the Unicode font */
  unicode: string;
  type: string; // word | end | pause | sajdah | rub-el-hizb
  verseKey: string;
  /** Word number inside its ayah (1-based), as in the audio word timings */
  position: number;
  /** On the verse-end marker of an ayah that closes a ruku */
  ruku?: Ruku;
};

export type MushafRow =
  | { line: number; type: "words"; words: MushafWord[]; centered?: boolean }
  | { line: number; type: "surah-name"; chapter: number }
  | { line: number; type: "bismillah"; chapter: number };

export type MushafPageData = {
  mushaf: MushafKey;
  page: number;
  totalPages: number;
  rows: MushafRow[];
  /** Surahs that appear on this page, in order */
  chapterIds: number[];
  firstKey: string;
  lastKey: string;
};

type ApiWord = {
  char_type_name: string;
  position?: number;
  line_number: number;
  page_number: number;
  code_v1?: string;
  code_v2?: string;
  text_qpc_hafs?: string;
  text_indopak_nastaleeq?: string;
};

type ApiVerse = { verse_key: string; words: ApiWord[] };

type ApiPage = { page_number: number; verse_mapping: Record<string, string> };

const chapterOf = (key: string) => Number(key.split(":")[0]);

/** Page index for one layout, plus the page where each surah starts. */
export async function getMushafIndex(key: MushafKey) {
  "use cache";
  cacheLife(QF_CACHE_LIFE);
  const pages = await getSortedPages(key);
  const chapterStart: Record<number, number> = {};
  for (const p of pages) {
    for (const [surah, range] of Object.entries(p.verse_mapping)) {
      if (range.split("-")[0] === "1" && !(Number(surah) in chapterStart)) chapterStart[Number(surah)] = p.page_number;
    }
  }
  return { totalPages: pages.length, chapterStart };
}

/** The first page (in page order) whose ayat include this one. Null if not found. */
function pageOfVerse(pages: ApiPage[], verseKey: string): number | null {
  const [surah, ayah] = verseKey.split(":").map(Number);
  for (const p of pages) {
    const range = p.verse_mapping[String(surah)];
    if (!range) continue;
    const [from, to = from] = range.split("-").map(Number);
    if (ayah >= from && ayah <= to) return p.page_number;
  }
  return null;
}

/** Every page of a layout with its ayat ({ surah: "from-to" }), in page order. */
async function getSortedPages(key: MushafKey): Promise<ApiPage[]> {
  const cfg = getMushafConfig(key)!;
  if (cfg.layoutSource === "qul") return qulPageMappings(getQulLayout(key)!);
  const data = await quranGet<{ pages: ApiPage[] }>("/pages", { mushaf: cfg.id });
  return [...data.pages].sort((a, b) => a.page_number - b.page_number);
}

/** The page of one ayah in a layout, from the layout's page index. Null if not found. */
export async function getVersePage(key: MushafKey, verseKey: string): Promise<number | null> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);
  return pageOfVerse(await getSortedPages(key), verseKey);
}

/** The page where each juz (para) starts in a layout, by juz number. */
export async function getJuzStartPages(key: MushafKey): Promise<Record<number, number>> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);
  const [pages, juzs] = await Promise.all([getSortedPages(key), getJuzs()]);
  return Object.fromEntries(juzs.map((j) => [j.number, pageOfVerse(pages, j.firstKey) ?? 1]));
}

/** The bismillah, taken unaltered from the words of ayah 1:1 (without its ayah-end marker). */
export async function getBismillah(): Promise<{ uthmani: string; indopak: string }> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);
  const data = await quranGet<{ verse: { words: ApiWord[] } }>("/verses/by_key/1:1", {
    words: true,
    word_fields: "text_qpc_hafs,text_indopak_nastaleeq",
  });
  const words = data.verse.words.filter((w) => w.char_type_name === "word");
  return {
    uthmani: words.map((w) => w.text_qpc_hafs ?? "").join(" "),
    indopak: words.map((w) => w.text_indopak_nastaleeq ?? "").join(" "),
  };
}

async function fetchPageVerses(cfg: MushafConfig, page: number): Promise<ApiVerse[]> {
  const verses: ApiVerse[] = [];
  let current: number | null = 1;
  while (current) {
    const data: { verses: ApiVerse[]; pagination?: { next_page: number | null } } = await quranGet(
      `/verses/by_page/${page}`,
      {
        mushaf: cfg.id,
        words: true,
        word_fields: `${cfg.field},text_qpc_hafs,line_number,page_number,char_type_name,position`,
        per_page: 50,
        page: current,
      },
    );
    verses.push(...data.verses);
    current = data.pagination?.next_page ?? null;
  }
  return verses;
}

function buildRows(
  pageNumber: number,
  cfg: MushafConfig,
  lines: Map<number, MushafWord[]>,
  chapters: Map<number, Chapter>,
): MushafRow[] {
  const maxLine = Math.max(...lines.keys());
  const rows: MushafRow[] = [];

  // Pages 1 and 2 are decorated pages: the ayat sit low on the page (for
  // example lines 11-16 in IndoPak 16-line) and the empty lines above are
  // decoration, not heading slots. Only the line(s) directly above the first
  // ayah hold the surah name (and the bismillah for Al-Baqarah).
  if (pageNumber <= 2) {
    const firstLine = Math.min(...lines.keys());
    const chapter = chapterOf(lines.get(firstLine)![0].verseKey);
    rows.push({ line: firstLine - 2, type: "surah-name", chapter });
    if (chapters.get(chapter)?.bismillahPre) rows.push({ line: firstLine - 1, type: "bismillah", chapter });
    for (let line = firstLine; line <= maxLine; line++) {
      const words = lines.get(line);
      if (words) rows.push({ line, type: "words", words });
    }
    return rows;
  }

  const lineCount = cfg.lines;

  for (let line = 1; line <= lineCount; line++) {
    const words = lines.get(line);
    if (words) {
      rows.push({ line, type: "words", words });
      continue;
    }
    // Empty line: it is a heading slot for the surah that starts next.
    let next = line + 1;
    while (next <= lineCount && !lines.has(next)) next++;

    if (next <= lineCount) {
      const chapter = chapterOf(lines.get(next)![0].verseKey);
      const pre = chapters.get(chapter)?.bismillahPre ?? false;
      const isLastBeforeAyat = line === next - 1;
      rows.push(
        isLastBeforeAyat && pre ? { line, type: "bismillah", chapter } : { line, type: "surah-name", chapter },
      );
    } else {
      // Bottom of the page: headings of the surah that starts on the next page.
      const lastWords = [...rows].reverse().find((r) => r.type === "words") as Extract<MushafRow, { type: "words" }> | undefined;
      if (!lastWords) continue;
      const chapter = chapterOf(lastWords.words[lastWords.words.length - 1].verseKey) + 1;
      if (chapter > 114) continue;
      // Position inside the bottom block of empty lines: 0 = name, 1 = bismillah.
      let blockFirst = line;
      while (blockFirst - 1 >= 1 && !lines.has(blockFirst - 1)) blockFirst--;
      const indexInBlock = line - blockFirst;
      const pre = chapters.get(chapter)?.bismillahPre ?? false;
      rows.push(indexInBlock === 1 && pre ? { line, type: "bismillah", chapter } : { line, type: "surah-name", chapter });
    }
  }
  return rows;
}

/** One mushaf page, ready to render. Cached at most 7 days (Developer Terms). */
export async function getMushafPage(key: MushafKey, page: number): Promise<MushafPageData> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);
  const cfg = getMushafConfig(key)!;
  if (cfg.layoutSource === "qul") return getQulMushafPage(cfg, page);
  const [verses, chapterList, index, rukus] = await Promise.all([
    fetchPageVerses(cfg, page),
    getChapters(),
    getMushafIndex(key),
    getRukus().catch(() => [] as Ruku[]), // the page still shows if ruku data is unavailable
  ]);
  const chapters = new Map(chapterList.map((c) => [c.id, c]));
  const rukuEnds = new Map(rukus.map((r) => [`${r.surah}:${r.lastAyah}`, r]));
  const isQcf = cfg.field === "code_v1" || cfg.field === "code_v2";

  const lines = new Map<number, MushafWord[]>();
  for (const verse of verses) {
    for (const w of verse.words) {
      if (w.page_number !== page) continue;
      const word: MushafWord = {
        text: (w[cfg.field] ?? "") as string,
        unicode: w.text_qpc_hafs ?? "",
        type: w.char_type_name,
        verseKey: verse.verse_key,
        position: w.position ?? 0,
      };
      // QCF docs: draw verse-end markers with the Unicode font, not the page font.
      if (isQcf && w.char_type_name === "end") word.text = word.unicode;
      if (w.char_type_name === "end" && rukuEnds.has(verse.verse_key)) word.ruku = rukuEnds.get(verse.verse_key);
      const list = lines.get(w.line_number) ?? [];
      list.push(word);
      lines.set(w.line_number, list);
    }
  }

  const rows = buildRows(page, cfg, lines, chapters);
  const chapterIds = [...new Set(verses.map((v) => chapterOf(v.verse_key)))];
  return {
    mushaf: key,
    page,
    totalPages: index.totalPages,
    rows,
    chapterIds,
    firstKey: verses[0]?.verse_key ?? "",
    lastKey: verses[verses.length - 1]?.verse_key ?? "",
  };
}

export type PageTranslation = { key: string; arabic: string; en: string; ur: string };

/**
 * English and Urdu translation of every ayah that appears on a mushaf page
 * (an ayah that starts on the page before is included whole), along with its
 * unaltered Uthmani Arabic text for copying/sharing.
 * Cached at most 7 days (Developer Terms).
 */
export async function getMushafPageTranslations(key: MushafKey, page: number): Promise<PageTranslation[]> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);
  const cfg = getMushafConfig(key)!;
  if (cfg.layoutSource === "qul") {
    const verses = await fetchVerses(qulPageVerseKeys(getQulLayout(key)!, page), {
      fields: "text_uthmani",
      translations: `${TRANSLATIONS.en.id},${TRANSLATIONS.ur.id}`,
    });
    return verses.map((v) => ({
      key: v.verse_key,
      arabic: v.text_uthmani ?? "",
      en: translationText(v, "en"),
      ur: translationText(v, "ur"),
    }));
  }
  const out: PageTranslation[] = [];
  let current: number | null = 1;
  while (current) {
    const data: {
      verses: { verse_key: string; text_uthmani?: string; translations?: { resource_id: number; text: string }[] }[];
      pagination?: { next_page: number | null };
    } = await quranGet(`/verses/by_page/${page}`, {
      mushaf: cfg.id,
      fields: "text_uthmani",
      translations: `${TRANSLATIONS.en.id},${TRANSLATIONS.ur.id}`,
      per_page: 50,
      page: current,
    });
    for (const v of data.verses) {
      out.push({
        key: v.verse_key,
        arabic: v.text_uthmani ?? "",
        en: translationText(v, "en"),
        ur: translationText(v, "ur"),
      });
    }
    current = data.pagination?.next_page ?? null;
  }
  return out;
}

/* --------------------- Layouts from the Quranic Universal Library --------------------- */

type ApiVerseWithExtras = ApiVerse & {
  text_uthmani?: string;
  translations?: { resource_id: number; text: string }[];
};

/** All ayah keys on a QUL page, in order. */
function qulPageVerseKeys(layout: QulLayout, page: number): string[] {
  const keys: string[] = [];
  for (const line of layout.pageLines[page - 1] ?? []) {
    if (line[0] !== "a") continue;
    for (const key of versesBetween(layout, line[3], line[4])) if (keys[keys.length - 1] !== key) keys.push(key);
  }
  return keys;
}

/**
 * Fetches some ayat from the Quran Foundation API, surah by surah, in blocks
 * of 50 (cached by quranGet), and returns them in the order asked.
 */
async function fetchVerses(keys: string[], params: Record<string, string | number | boolean>): Promise<ApiVerseWithExtras[]> {
  const blocks = new Map<string, { surah: number; block: number }>();
  for (const key of keys) {
    const [surah, ayah] = key.split(":").map(Number);
    const block = Math.floor((ayah - 1) / 50) + 1;
    blocks.set(`${surah}-${block}`, { surah, block });
  }
  const results = await Promise.all(
    [...blocks.values()].map(({ surah, block }) =>
      quranGet<{ verses: ApiVerseWithExtras[] }>(`/verses/by_chapter/${surah}`, { ...params, per_page: 50, page: block }),
    ),
  );
  const byKey = new Map(results.flatMap((r) => r.verses).map((v) => [v.verse_key, v]));
  return keys.map((k) => byKey.get(k)).filter((v): v is ApiVerseWithExtras => Boolean(v));
}

/**
 * One page of a QUL layout. QUL says which words sit on each line; the words
 * themselves (text, ayah markers, positions) come from Quran Foundation.
 * Where QUL counts one more or one fewer word in an ayah than Quran Foundation
 * (rare), each word is still placed exactly once, on the nearest line.
 */
async function getQulMushafPage(cfg: MushafConfig, page: number): Promise<MushafPageData> {
  const layout = getQulLayout(cfg.key)!;
  const lines = layout.pageLines[page - 1] ?? [];
  const keys = qulPageVerseKeys(layout, page);
  const [verses, rukus] = await Promise.all([
    fetchVerses(keys, { words: true, word_fields: `${cfg.field},text_qpc_hafs,char_type_name,position` }),
    getRukus().catch(() => [] as Ruku[]),
  ]);
  const rukuEnds = new Map(rukus.map((r) => [`${r.surah}:${r.lastAyah}`, r]));
  const wordsOf = new Map(verses.map((v) => [v.verse_key, [...v.words].sort((a, b) => (a.position ?? 0) - (b.position ?? 0))]));
  const qulCount = (key: string) => {
    const [surah, ayah] = key.split(":").map(Number);
    return layout.verseWords[String(surah)]?.[ayah - 1] ?? 0;
  };

  // How many Quran Foundation words of each ayah are already on earlier lines.
  const placed = new Map<string, number>();
  const rows: MushafRow[] = [];
  let lastChapter = 0;

  for (const line of lines) {
    if (line[0] === "n") {
      lastChapter = line[3];
      rows.push({ line: line[1], type: "surah-name", chapter: line[3] });
      continue;
    }
    if (line[0] === "b") {
      // A bismillah follows its surah's name, which may be the line above or (rarely) on the page before.
      let chapter = lastChapter;
      if (!chapter) {
        const next = lines.find((l) => l[0] === "a" && l[1] > line[1]);
        if (next && next[0] === "a") chapter = parseLocation(next[3]).surah;
      }
      rows.push({ line: line[1], type: "bismillah", chapter });
      continue;
    }

    const [, lineNumber, centered, from, to] = line;
    const first = parseLocation(from);
    const last = parseLocation(to);
    const words: MushafWord[] = [];
    for (const key of versesBetween(layout, from, to)) {
      const qf = wordsOf.get(key) ?? [];
      const isFirst = key === `${first.surah}:${first.ayah}`;
      const isLast = key === `${last.surah}:${last.ayah}`;
      // The first word of this ayah on the page, if the ayah began on the page before.
      if (!placed.has(key) && isFirst && first.word > 1) placed.set(key, Math.min(first.word, qf.length) - 1);
      const endQul = isLast ? last.word : qulCount(key);
      const end = endQul >= qulCount(key) ? qf.length : Math.min(endQul, qf.length);
      const start = placed.get(key) ?? 0;
      for (const w of qf.slice(start, Math.max(start, end))) {
        const isEnd = w.char_type_name === "end";
        words.push({
          text: (w[cfg.field] ?? "") as string,
          unicode: w.text_qpc_hafs ?? "",
          type: w.char_type_name,
          verseKey: key,
          position: w.position ?? 0,
          ...(isEnd && rukuEnds.has(key) ? { ruku: rukuEnds.get(key) } : {}),
        });
      }
      placed.set(key, Math.max(start, end));
    }
    rows.push({ line: lineNumber, type: "words", words, centered: centered === 1 });
  }

  return {
    mushaf: cfg.key,
    page,
    totalPages: layout.pages,
    rows,
    chapterIds: [...new Set(keys.map(chapterOf))],
    firstKey: keys[0] ?? "",
    lastKey: keys[keys.length - 1] ?? "",
  };
}
