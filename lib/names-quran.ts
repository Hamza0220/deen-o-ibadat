import "server-only";
import { getKidsAyah, type KidsAudio } from "@/lib/kids/content";
import { isSameName, type AllahName } from "@/lib/names";

/**
 * The end of Surah Al-Hashr (59:22-24), where Allah's names come one after another ("He is Allah, other than whom
 * there is no deity, the Sovereign, the Pure, the Perfection..."). The ayat are taken from Quran Foundation exactly
 * as given, with the recitation of Mishary al-Afasy and its word timings, so the names page can show each name at
 * the moment it is recited. Each word is only marked with the number of the name it is in the Tirmidhi list.
 */

export const HASHR_KEYS = ["59:22", "59:23", "59:24"] as const;

export type NamedWord = { position: number; text: string; /** The name's number (1-99), or null */ name: number | null };

export type NamedAyah = { key: string; words: NamedWord[]; urdu: string; english: string; audio: KidsAudio };

/** The three ayat with every recited name marked, or an empty list if any ayah or its recitation is missing. */
export async function getHashrNames(names: AllahName[]): Promise<NamedAyah[]> {
  const ayat = await Promise.all(HASHR_KEYS.map((key) => getKidsAyah(key)));
  if (ayat.some((a) => !a.audio || a.audio.timings.length === 0)) return [];
  return ayat.map((a) => ({
    key: a.key,
    urdu: a.urdu,
    english: a.english,
    audio: a.audio as KidsAudio,
    words: a.words.map((w) => ({
      position: w.position,
      text: w.text,
      name: names.find((n) => isSameName(w.text, n.ar))?.n ?? null,
    })),
  }));
}
