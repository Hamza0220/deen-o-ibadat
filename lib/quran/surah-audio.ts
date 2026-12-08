import "server-only";
import { cacheLife } from "next/cache";
import { QF_CACHE_LIFE, quranGet } from "./api";
import { audioUrl } from "./tonight";

/**
 * Continuous (gapless) recitation: Quran Foundation also offers each surah as ONE audio file, with the time each
 * ayah starts and ends inside it. Playing that file runs straight on from ayah to ayah, like a recited parah, instead
 * of stopping and loading a new file after every ayah. The same human recitation, never text-to-speech.
 */

/** [word position (1-based), start ms, end ms] */
type Timing = [position: number, start: number, end: number];

/** Where one ayah sits inside its surah's single audio file. Times are milliseconds in that file. */
export type Clip = { file: string; from: number; to: number; words: Timing[] };

type ApiReciter = { id: number; name: string; style?: { name?: string } | null };
type ApiTimestamp = { verse_key: string; timestamp_from: number; timestamp_to: number; segments?: number[][] };

const letters = (s: string | null | undefined) => (s ?? "").toLowerCase().replace(/[^a-z]/g, "");

/**
 * The surah-file reciter for an ayah-by-ayah recitation. The two lists share ids, but the id alone is not trusted:
 * the style (an unnamed style is Murattal) and the end of the name must match too, so a voice is never swapped.
 */
async function surahReciterFor(recitationId: number): Promise<number | null> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);
  const [surahFiles, ayahFiles] = await Promise.all([
    quranGet<{ reciters: ApiReciter[] }>("/resources/chapter_reciters", { language: "en" }),
    quranGet<{ recitations: { id: number; reciter_name: string; style: string | null }[] }>("/resources/recitations", {
      language: "en",
    }),
  ]);
  const ayahReciter = ayahFiles.recitations.find((r) => r.id === recitationId);
  const surahReciter = surahFiles.reciters.find((r) => r.id === recitationId);
  if (!ayahReciter || !surahReciter) return null;
  const sameStyle = letters(surahReciter.style?.name || "murattal") === letters(ayahReciter.style || "murattal");
  const sameName = letters(surahReciter.name).slice(-5) === letters(ayahReciter.reciter_name).slice(-5);
  return sameStyle && sameName ? surahReciter.id : null;
}

/** Keeps [position, start, end] word timings and drops malformed entries (the API sometimes sends partial ones). */
function timings(segments: number[][] | undefined): Timing[] {
  const out: Timing[] = [];
  for (const seg of segments ?? []) {
    if (!Array.isArray(seg) || seg.length < 3) continue;
    const [position, start, end] = seg.slice(-3);
    if ([position, start, end].every(Number.isFinite) && position > 0 && end > start) out.push([position, start, end]);
  }
  return out.sort((a, b) => a[1] - b[1]);
}

/** Every ayah of one surah as a clip of the surah's file, by ayah key. Null when the reciter has no surah files. */
async function surahClips(recitationId: number, chapter: number): Promise<Map<string, Clip> | null> {
  const reciter = await surahReciterFor(recitationId);
  if (reciter === null) return null;
  const data = await quranGet<{ audio_file?: { audio_url?: string; timestamps?: ApiTimestamp[] } }>(
    `/chapter_recitations/${reciter}/${chapter}`,
    { segments: true },
  );
  const file = data.audio_file?.audio_url;
  const stamps = data.audio_file?.timestamps ?? [];
  if (!file || stamps.length === 0) return null;
  return new Map(
    stamps.map((t) => [
      t.verse_key,
      { file: audioUrl(file), from: t.timestamp_from, to: t.timestamp_to, words: timings(t.segments) },
    ]),
  );
}

/**
 * Adds each ayah's clip of its surah's single file. All or nothing: if any ayah has no clip (or the API fails),
 * the list comes back unchanged and the players use one file per ayah as before.
 */
export async function withClips<T extends { key: string }>(
  items: T[],
  recitationId: number,
): Promise<(T & { clip?: Clip })[]> {
  const chapters = [...new Set(items.map((i) => Number(i.key.split(":")[0])))];
  try {
    const maps = await Promise.all(chapters.map((c) => surahClips(recitationId, c)));
    if (maps.some((m) => m === null)) return items;
    const byKey = new Map(maps.flatMap((m) => [...m!.entries()]));
    const clipped = items.map((i) => ({ ...i, clip: byKey.get(i.key) }));
    return clipped.every((i) => i.clip && i.clip.to > i.clip.from) ? clipped : items;
  } catch {
    return items;
  }
}
