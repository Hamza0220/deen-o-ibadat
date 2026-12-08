import "server-only";
import { cacheLife } from "next/cache";
import { cached } from "@/lib/cache/redis";
import { QF_CACHE_LIFE, quranGet } from "./api";
import { getChapters } from "./structure";
import { RECITER, audioUrl } from "./tonight";
import { withClips, type Clip } from "./surah-audio";

/**
 * Human recitation for a range of ayat (one file per ayah), with the time
 * each word is recited, from the Quran Foundation API. The reader uses the
 * timings to highlight the ayah and word being recited. Never text-to-speech.
 */

/** [word position (1-based), start ms, end ms], relative to the start of the ayah's file */
export type WordTiming = [position: number, start: number, end: number];

/** `words` are timed in the ayah's own file; `clip` (when present) places the ayah, and its words, in the surah's file. */
export type RecitedAyah = { key: string; url: string; words: WordTiming[]; clip?: Clip };

type ApiAudioFile = { verse_key: string; url: string; segments?: number[][] };

const PER_PAGE = 50;

/**
 * The API gives segments as [index, position, start, end] (sometimes without
 * the index). Keeps the last three numbers and drops malformed entries.
 */
function toTimings(segments: number[][] | undefined): WordTiming[] {
  const timings: WordTiming[] = [];
  for (const seg of segments ?? []) {
    if (!Array.isArray(seg) || seg.length < 3) continue;
    const [position, start, end] = seg.slice(-3);
    if ([position, start, end].every(Number.isFinite) && position > 0 && end > start) {
      timings.push([position, start, end]);
    }
  }
  return timings.sort((a, b) => a[1] - b[1]);
}

const parseKey = (key: string) => key.split(":").map(Number) as [number, number];

export type Reciter = { id: number; name: string; style: string | null };

/** Every reciter Quran Foundation offers for ayah-by-ayah recitation (the reader can choose one). */
export async function getReciters(): Promise<Reciter[]> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);
  const data = await quranGet<{
    recitations: { id: number; reciter_name: string; style: string | null; translated_name?: { name: string } }[];
  }>("/resources/recitations", { language: "en" });
  return data.recitations
    .map((r) => ({ id: r.id, name: r.translated_name?.name || r.reciter_name, style: r.style }))
    .sort((a, b) => (a.id === RECITER.id ? -1 : b.id === RECITER.id ? 1 : a.name.localeCompare(b.name)));
}

/**
 * Every ayah from `firstKey` to `lastKey` (it may cross surahs), in reading order. With `continuous`, each ayah also
 * gets its place in its surah's single file, so a page can be recited without a pause between ayat.
 */
export async function getRecitationRange(
  firstKey: string,
  lastKey: string,
  reciterId: number = RECITER.id,
  continuous = false,
): Promise<RecitedAyah[]> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);
  // The finished page of ayat is kept in Redis as one key (1 day), shared by every server instance.
  const key = `dio:v2:recite-range:${reciterId}:${firstKey}:${lastKey}${continuous ? ":c" : ""}`;
  return cached(key, QF_CACHE_LIFE.revalidate, async () => {
    const ayat = await loadRecitationRange(firstKey, lastKey, reciterId);
    return continuous ? withClips(ayat, reciterId) : ayat;
  });
}

async function loadRecitationRange(firstKey: string, lastKey: string, reciterId: number): Promise<RecitedAyah[]> {
  const [firstSurah, firstAyah] = parseKey(firstKey);
  const [lastSurah, lastAyah] = parseKey(lastKey);
  const chapters = await getChapters();

  const requests: Promise<RecitedAyah[]>[] = [];
  for (let surah = firstSurah; surah <= lastSurah; surah++) {
    const from = surah === firstSurah ? firstAyah : 1;
    const to = surah === lastSurah ? lastAyah : (chapters.find((c) => c.id === surah)?.versesCount ?? 0);
    // Only the API pages that hold ayat from..to.
    for (let page = Math.ceil(from / PER_PAGE); page <= Math.ceil(to / PER_PAGE); page++) {
      requests.push(
        quranGet<{ audio_files: ApiAudioFile[] }>(`/recitations/${reciterId}/by_chapter/${surah}`, {
          fields: "segments",
          per_page: PER_PAGE,
          page,
        }).then((data) =>
          data.audio_files
            .filter((f) => {
              const ayah = parseKey(f.verse_key)[1];
              return ayah >= from && ayah <= to;
            })
            .map((f) => ({ key: f.verse_key, url: audioUrl(f.url), words: toTimings(f.segments) })),
        ),
      );
    }
  }

  const ayat = (await Promise.all(requests)).flat();
  return ayat.sort((a, b) => {
    const [sa, aa] = parseKey(a.key);
    const [sb, ab] = parseKey(b.key);
    return sa - sb || aa - ab;
  });
}
