/**
 * Keeps only one recitation playing at a time: every player announces when
 * it starts, and the others pause. Browser only.
 */

const EVENT = "dio-audio-play";

/**
 * Plays `el`, fetching its file again first if the last try failed. An audio element that has failed once (a moment
 * without internet) rejects every later play() without asking the network again.
 */
export function playFresh(el: HTMLAudioElement): Promise<void> {
  if (el.error) el.load();
  return el.play();
}

/** play() rejects with AbortError when a pause or a new file cuts in before the sound starts. That is not a failure. */
export function wasInterrupted(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

export function announcePlay(id: string): void {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { id } }));
}

/** Calls `onOther` when a different player starts. Returns the unsubscribe function. */
export function onOtherPlay(id: string, onOther: () => void): () => void {
  const listener = (event: Event) => {
    if ((event as CustomEvent<{ id: string }>).detail?.id !== id) onOther();
  };
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

/** What the page recitation is reciting now, for highlighting (null = nothing). */
export type RecitePosition = { key: string; position: number | null } | null;

const POSITION_EVENT = "dio-recite-position";

export function announceRecitePosition(position: RecitePosition): void {
  window.dispatchEvent(new CustomEvent(POSITION_EVENT, { detail: position }));
}

/** Calls `onChange` whenever the reciting ayah or word changes. Returns the unsubscribe function. */
export function onRecitePosition(onChange: (position: RecitePosition) => void): () => void {
  const listener = (event: Event) => onChange((event as CustomEvent<RecitePosition>).detail ?? null);
  window.addEventListener(POSITION_EVENT, listener);
  return () => window.removeEventListener(POSITION_EVENT, listener);
}

const FROM_EVENT = "dio-recite-from";

/** Asks the page recitation to start playing from ayah `key`. */
export function requestReciteFrom(key: string): void {
  window.dispatchEvent(new CustomEvent(FROM_EVENT, { detail: { key } }));
}

export function onReciteFromRequest(onRequest: (key: string) => void): () => void {
  const listener = (event: Event) => {
    const key = (event as CustomEvent<{ key: string }>).detail?.key;
    if (key) onRequest(key);
  };
  window.addEventListener(FROM_EVENT, listener);
  return () => window.removeEventListener(FROM_EVENT, listener);
}

let autoAdvanceUntil = 0;

/** Remembers for a short window that page recitation just finished and moved to the next page. */
export function markAutoAdvance(): void {
  autoAdvanceUntil = Date.now() + 15_000;
}

/** Returns true once if the previous page just auto-advanced to this page. */
export function consumeAutoAdvance(): boolean {
  const ok = Date.now() < autoAdvanceUntil;
  autoAdvanceUntil = 0;
  return ok;
}
