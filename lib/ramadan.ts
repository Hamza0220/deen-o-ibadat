/**
 * Which night of Ramadan it is, from the Taraweeh start date the user sets.
 * Saved on this device only. Safe for client and server (no secrets).
 */

export const TOTAL_NIGHTS = 30;

export const TARAWEEH_START_KEY = "dio:v1:taraweeh-start";

/**
 * Expected first Taraweeh night of Ramadan 1448 / 2027 (the evening before the
 * first fast, expected around 8 February). The real date depends on the moon
 * sighting where the user lives, so the user can change it.
 */
export const EXPECTED_FIRST_NIGHT = "2027-02-07";

/** Accepts only YYYY-MM-DD. */
export function isIsoDate(value: string | null): value is string {
  return value !== null && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00`));
}

/**
 * Night number for a given day: night 1 is the start date itself.
 * Returns null before Ramadan starts or after night 30 (the app then shows a preview).
 */
export function nightOn(startIso: string, today: Date = new Date()): number | null {
  const start = new Date(`${startIso}T00:00:00`);
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const night = Math.round((day.getTime() - start.getTime()) / 86_400_000) + 1;
  return night >= 1 && night <= TOTAL_NIGHTS ? night : null;
}

/** Fired on this page when the start date changes (other tabs hear the storage event). */
export const TARAWEEH_START_EVENT = "dio-taraweeh-start-change";

/** For useSyncExternalStore: calls onChange when the saved start date changes, here or in another tab. */
export function subscribeTaraweehStart(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === TARAWEEH_START_KEY) onChange();
  };
  window.addEventListener(TARAWEEH_START_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(TARAWEEH_START_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** The first night to count towards: the user's own date, or the expected one. */
export function firstNight(): string {
  return readTaraweehStart() ?? EXPECTED_FIRST_NIGHT;
}

export function readTaraweehStart(): string | null {
  try {
    const saved = window.localStorage.getItem(TARAWEEH_START_KEY);
    return isIsoDate(saved) ? saved : null;
  } catch {
    return null;
  }
}

export function saveTaraweehStart(value: string | null): void {
  try {
    if (value && isIsoDate(value)) window.localStorage.setItem(TARAWEEH_START_KEY, value);
    else window.localStorage.removeItem(TARAWEEH_START_KEY);
  } catch {
    // Storage blocked: the choice still applies until the page is closed.
  }
}

export function isValidNight(value: number): boolean {
  return Number.isInteger(value) && value >= 1 && value <= TOTAL_NIGHTS;
}
