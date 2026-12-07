/**
 * Noor World progress, kept only on this device (no data about children ever
 * leaves it). "Clear my data on this device" in Settings removes it, like
 * every other dio: key.
 */

export const KIDS_PROGRESS_KEY = "dio:v1:kids-progress";
const CHANGE_EVENT = "dio-kids-progress-change";

export type KidsProgress = {
  /** The child has opened the Gate of Noor at least once */
  gateOpened: boolean;
  /** Ids of finished islands */
  done: string[];
};

const EMPTY: KidsProgress = { gateOpened: false, done: [] };

let cachedRaw: string | null | undefined;
let cachedValue: KidsProgress = EMPTY;

/** Reads the saved progress. Returns the same object until it changes (safe for useSyncExternalStore). */
export function readKidsProgress(): KidsProgress {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KIDS_PROGRESS_KEY);
  } catch {
    // Storage blocked: progress lasts only while the page is open.
  }
  if (raw === cachedRaw) return cachedValue;
  cachedRaw = raw;
  try {
    const parsed = raw ? (JSON.parse(raw) as Partial<KidsProgress>) : {};
    cachedValue = {
      gateOpened: parsed.gateOpened === true,
      done: Array.isArray(parsed.done) ? parsed.done.filter((id): id is string => typeof id === "string") : [],
    };
  } catch {
    cachedValue = EMPTY;
  }
  return cachedValue;
}

export const serverKidsProgress = (): KidsProgress | null => null;

function save(next: KidsProgress) {
  try {
    window.localStorage.setItem(KIDS_PROGRESS_KEY, JSON.stringify(next));
  } catch {
    // Storage blocked: keep it in memory for this visit.
    cachedRaw = JSON.stringify(next);
    cachedValue = next;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function markGateOpened() {
  const now = readKidsProgress();
  if (!now.gateOpened) save({ ...now, gateOpened: true });
}

export function markIslandDone(id: string) {
  const now = readKidsProgress();
  if (!now.done.includes(id)) save({ ...now, gateOpened: true, done: [...now.done, id] });
}

export function subscribeKidsProgress(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === KIDS_PROGRESS_KEY) onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}
