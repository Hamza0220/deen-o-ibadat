import { readProfiles, subscribeProfiles } from "@/lib/profiles";

/**
 * Noor World progress, kept only on this device (no data about children ever leaves it). Each child profile
 * has its own progress; without a child profile, the device has one shared ("guest") progress. "Clear my data
 * on this device" in Settings removes all of it, like every other dio: key.
 */

export const KIDS_PROGRESS_KEY = "dio:v1:kids-progress";
/** Noorani Qaida progress of Noor World (lib/kids/qaida-progress.ts); moved and removed together with the rest */
export const QAIDA_PROGRESS_KEY = "dio:v1:kids-qaida";
/** The roza diary of Noor World (lib/kids/roza.ts); moved and removed together with the rest */
export const ROZA_KEY = "dio:v1:kids-roza";
/** The good deeds chart of Noor World (lib/kids/nekiyan.ts); moved and removed together with the rest */
export const NEKIYAN_KEY = "dio:v1:kids-nekiyan";
const CHANGE_EVENT = "dio-kids-progress-change";

export type KidsProgress = {
  /** The child has opened the Gate of Noor at least once */
  gateOpened: boolean;
  /** Ids of finished stages */
  done: string[];
  /** Guided tours already seen ("map", "stage") */
  tours: string[];
};

const EMPTY: KidsProgress = { gateOpened: false, done: [], tours: [] };

/** Guided tours seen on this device, by anyone: a tour seen once is not shown again by itself (it is still on "?") */
const TOURS_KEY = `${KIDS_PROGRESS_KEY}-tours`;

const keyFor = (kidId: string | null) => (kidId ? `${KIDS_PROGRESS_KEY}:${kidId}` : KIDS_PROGRESS_KEY);

/** The child whose progress is shown: the active profile when it is a child, otherwise the guest. */
export function activeKidId(): string | null {
  const state = readProfiles();
  const active = state.profiles.find((p) => p.id === state.activeId);
  return active?.kind === "kid" ? active.id : null;
}

const strings = (value: unknown) => (Array.isArray(value) ? value.filter((x): x is string => typeof x === "string") : []);

function parse(raw: string | null): KidsProgress {
  if (!raw) return EMPTY;
  try {
    const data = JSON.parse(raw) as Partial<KidsProgress>;
    return { gateOpened: data.gateOpened === true, done: strings(data.done), tours: strings(data.tours) };
  } catch {
    return EMPTY;
  }
}

/** Used only when storage is blocked: progress then lasts while the page is open. */
const memory = new Map<string, string>();

function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}

let cachedKey: string | undefined;
let cachedRaw: string | null | undefined;
let cachedTours: string | null | undefined;
let cachedValue: KidsProgress = EMPTY;

function deviceTours(raw: string | null): string[] {
  try {
    return raw ? strings(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

/**
 * Progress of the active child, with the tours seen on this device by anyone. Returns the same object until it
 * changes (safe for useSyncExternalStore).
 */
export function readKidsProgress(): KidsProgress {
  const key = keyFor(activeKidId());
  const raw = readRaw(key);
  const tours = readRaw(TOURS_KEY);
  if (key === cachedKey && raw === cachedRaw && tours === cachedTours) return cachedValue;
  cachedKey = key;
  cachedRaw = raw;
  cachedTours = tours;
  const progress = parse(raw);
  cachedValue = { ...progress, tours: [...new Set([...progress.tours, ...deviceTours(tours)])] };
  return cachedValue;
}

/** Progress of one child (for the grown-ups' view of the family) */
export function readKidsProgressFor(kidId: string): KidsProgress {
  return parse(readRaw(keyFor(kidId)));
}

export const serverKidsProgress = (): KidsProgress | null => null;

function save(next: KidsProgress) {
  const key = keyFor(activeKidId());
  const raw = JSON.stringify(next);
  try {
    window.localStorage.setItem(key, raw);
  } catch {
    memory.set(key, raw);
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function markGateOpened() {
  const now = readKidsProgress();
  if (!now.gateOpened) save({ ...now, gateOpened: true });
}

export function markStageDone(id: string) {
  const now = readKidsProgress();
  if (!now.done.includes(id)) save({ ...now, gateOpened: true, done: [...now.done, id] });
}

/** Remembers on this device that a tour was seen, so it does not open by itself again for any profile. */
export function markTourSeen(tour: string) {
  const seen = deviceTours(readRaw(TOURS_KEY));
  if (seen.includes(tour)) return;
  const raw = JSON.stringify([...seen, tour]);
  try {
    window.localStorage.setItem(TOURS_KEY, raw);
  } catch {
    memory.set(TOURS_KEY, raw);
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/**
 * The first child profile on a device takes over the progress made before profiles existed, so nothing a
 * child already finished is lost.
 */
export function adoptGuestProgress(kidId: string) {
  try {
    const guest = window.localStorage.getItem(KIDS_PROGRESS_KEY);
    if (!guest || window.localStorage.getItem(keyFor(kidId))) return;
    window.localStorage.setItem(keyFor(kidId), guest);
    window.localStorage.removeItem(KIDS_PROGRESS_KEY);
    const qaida = window.localStorage.getItem(QAIDA_PROGRESS_KEY);
    if (qaida && !window.localStorage.getItem(`${QAIDA_PROGRESS_KEY}:${kidId}`)) {
      window.localStorage.setItem(`${QAIDA_PROGRESS_KEY}:${kidId}`, qaida);
      window.localStorage.removeItem(QAIDA_PROGRESS_KEY);
    }
    for (const base of [ROZA_KEY, NEKIYAN_KEY]) {
      const saved = window.localStorage.getItem(base);
      if (saved && !window.localStorage.getItem(`${base}:${kidId}`)) {
        window.localStorage.setItem(`${base}:${kidId}`, saved);
        window.localStorage.removeItem(base);
      }
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Storage blocked: nothing to move.
  }
}

/** Removes a child's progress when their profile is deleted */
export function removeKidProgress(kidId: string) {
  try {
    window.localStorage.removeItem(keyFor(kidId));
    window.localStorage.removeItem(`${QAIDA_PROGRESS_KEY}:${kidId}`);
    window.localStorage.removeItem(`${ROZA_KEY}:${kidId}`);
    window.localStorage.removeItem(`${NEKIYAN_KEY}:${kidId}`);
  } catch {
    memory.delete(keyFor(kidId));
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeKidsProgress(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key?.startsWith(KIDS_PROGRESS_KEY)) onChange();
  };
  const offProfiles = subscribeProfiles(onChange); // switching child shows that child's progress
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    offProfiles();
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}
