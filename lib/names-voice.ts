/**
 * A person reciting each of the 99 names, one file per name at public/audio/names/01.mp3 … 99.mp3, in the order of
 * the hadith (lib/names.ts). Never text-to-speech, and only a recording the app has the right to play. Put the
 * reciter's name in `by` once all 99 files are there; while it is null the names are shown and no play button
 * appears, so no sound is ever promised that is not there.
 */
export const NAMES_VOICE: { by: string } | null = null;

export function nameVoiceUrl(n: number): string {
  return `/audio/names/${String(n).padStart(2, "0")}.mp3`;
}
