/**
 * Keeps only one recitation playing at a time: every player announces when
 * it starts, and the others pause. Browser only.
 */

const EVENT = "dio-audio-play";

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
