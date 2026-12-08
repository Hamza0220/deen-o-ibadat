/**
 * Stable choices for quizzes, so a question looks the same on every visit and on the server and the client.
 * Shared by the stage content builders (content.ts, salah-content.ts).
 */

/** A stable number from a string (FNV-1a with a final mix). */
export function seed(text: string): number {
  let h = 0x811c9dc5;
  for (const ch of text) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

/** The answer placed among the other options at a stable slot chosen by `by`. */
export function placeAnswer<T>(answer: T, others: T[], by: number): T[] {
  const slot = by % (others.length + 1);
  return [...others.slice(0, slot), answer, ...others.slice(slot)];
}

/** `count` items of a list starting at a stable offset, wrapping around. */
export function rotatePick<T>(items: readonly T[], count: number, by: number): T[] {
  if (items.length === 0) return [];
  const start = by % items.length;
  return [...items.slice(start), ...items.slice(0, start)].slice(0, count);
}
