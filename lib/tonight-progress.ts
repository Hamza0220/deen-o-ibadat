import { adultKey, subscribeProfiles } from "@/lib/profiles";

/**
 * Shared client-side store for completed nights/juz (`dio:v1:khatam`),
 * keeping `/tonight` and `/tracker` ("Khatam and fasts") in sync on this device,
 * isolated per grown-up profile when family profiles are used.
 */

export const KHATAM_KEY = "dio:v1:khatam";
export const TRACKER_EVENT = "dio-tracker-change";

export type KhatamProgress = { juz: number[]; completed: number };

export function readKhatamRaw(): string {
  try {
    return window.localStorage.getItem(adultKey(KHATAM_KEY)) ?? "";
  } catch {
    return "";
  }
}

export function parseCompletedJuz(raw: string): KhatamProgress {
  try {
    const v = JSON.parse(raw || "{}") as Partial<KhatamProgress>;
    const juz = Array.isArray(v.juz)
      ? [...new Set(v.juz.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= 30))].sort((a, b) => a - b)
      : [];
    const completed = typeof v.completed === "number" && Number.isInteger(v.completed) && v.completed >= 0 ? v.completed : 0;
    return { juz, completed };
  } catch {
    return { juz: [], completed: 0 };
  }
}

export function subscribeKhatam(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key?.startsWith(KHATAM_KEY)) onChange();
  };
  const offProfiles = subscribeProfiles(onChange);
  window.addEventListener(TRACKER_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    offProfiles();
    window.removeEventListener(TRACKER_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function toggleCompletedJuz(nightOrJuz: number): boolean {
  if (!Number.isInteger(nightOrJuz) || nightOrJuz < 1 || nightOrJuz > 30) return false;
  const latest = parseCompletedJuz(readKhatamRaw());
  const next = new Set(latest.juz);
  if (next.has(nightOrJuz)) next.delete(nightOrJuz);
  else next.add(nightOrJuz);
  const updated: KhatamProgress = {
    juz: [...next].sort((a, b) => a - b),
    completed: latest.completed,
  };
  try {
    window.localStorage.setItem(adultKey(KHATAM_KEY), JSON.stringify(updated));
    window.dispatchEvent(new Event(TRACKER_EVENT));
    return true;
  } catch {
    return false;
  }
}
