import { adultKey, subscribeProfiles } from "./profiles";

/**
 * Asaan mode: a calm, simple version of the app for elders and anyone who finds small text hard. Large text,
 * high contrast, six big buttons, no animation. Its own pages live under /asaan, outside the app frame.
 * Settings for it are kept only on this device (tasbeeh count is kept separate per adult profile).
 */

/** Surahs offered in Asaan mode: ones many people read often. Numbers only; names and text come from the API. */
export const ASAAN_SURAHS = [1, 36, 55, 56, 67, 18, 112, 113, 114] as const;

export const ASAAN_START_KEY = "dio:v1:asaan-start";
export const ASAAN_TASBEEH_KEY = "dio:v1:asaan-tasbeeh";
const CHANGE_EVENT = "dio-asaan-change";

/** Read a small string value from storage; null when storage is blocked or the value is missing. */
function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Storage blocked: the choice lasts only while the page is open.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeAsaan(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key === ASAAN_START_KEY || event.key.startsWith(ASAAN_TASBEEH_KEY)) onChange();
  };
  const offProfiles = subscribeProfiles(onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    offProfiles();
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** True when this device should open Asaan mode instead of the full Home page. */
export const readAsaanStart = (): boolean => read(ASAAN_START_KEY) === "on";
export const setAsaanStart = (on: boolean) => write(ASAAN_START_KEY, on ? "on" : null);

/** The Asaan tasbeeh count for the active adult profile (one simple counter). */
export function readAsaanCount(): number {
  const n = Number(read(adultKey(ASAAN_TASBEEH_KEY)));
  return Number.isInteger(n) && n > 0 ? n : 0;
}
export const setAsaanCount = (n: number) =>
  write(adultKey(ASAAN_TASBEEH_KEY), n > 0 ? String(Math.floor(n)) : null);

/**
 * Set for one visit when the reader taps "Full app", so the start switch does not send them straight back to
 * Asaan mode while they are looking around. Cleared when the browser tab closes.
 */
const VISIT_KEY = "dio:asaan-left";
export function markLeftAsaan() {
  try {
    window.sessionStorage.setItem(VISIT_KEY, "1");
  } catch {
    // ignore
  }
}
export function leftAsaanThisVisit(): boolean {
  try {
    return window.sessionStorage.getItem(VISIT_KEY) === "1";
  } catch {
    return false;
  }
}
