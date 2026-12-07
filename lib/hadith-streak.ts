/**
 * Daily hadith streak, kept on this device only (localStorage). Nothing is
 * sent to a server. Browser only.
 *
 * Stored value: the dates (YYYY-MM-DD, device's local calendar) on which the
 * reader marked the day's hadith as read.
 */

export const HADITH_DAYS_KEY = "dio:v1:hadith-days";
export const HADITH_DAYS_EVENT = "dio-hadith-days-change";
const KEEP_DAYS = 400;

export type StreakStats = {
  /** Days in a row up to today (or up to yesterday while today is still open) */
  current: number;
  best: number;
  total: number;
  readToday: boolean;
  /** The last 7 days, oldest first */
  week: { date: string; read: boolean; isToday: boolean }[];
};

/** Local calendar date as YYYY-MM-DD. */
export function localDate(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function shift(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return localDate(new Date(y, m - 1, d + days));
}

/** Raw stored value (a string, so it can be a useSyncExternalStore snapshot). */
export function readDaysRaw(): string {
  try {
    return window.localStorage.getItem(HADITH_DAYS_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

export function parseDays(raw: string): string[] {
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter((d): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d));
  } catch {
    return [];
  }
}

/** Marks today as read. Returns false if it could not be saved (private mode, full storage). */
export function markTodayRead(): boolean {
  const days = new Set(parseDays(readDaysRaw()));
  days.add(localDate());
  const sorted = [...days].sort().slice(-KEEP_DAYS);
  try {
    window.localStorage.setItem(HADITH_DAYS_KEY, JSON.stringify(sorted));
    window.dispatchEvent(new Event(HADITH_DAYS_EVENT));
    return true;
  } catch {
    return false;
  }
}

export function streakStats(days: string[], today = localDate()): StreakStats {
  const read = new Set(days);
  const readToday = read.has(today);

  // A streak stays alive until the end of today, so start from yesterday if today is not read yet.
  let current = 0;
  for (let day = readToday ? today : shift(today, -1); read.has(day); day = shift(day, -1)) current++;

  let best = 0;
  let run = 0;
  let previous = "";
  for (const day of [...read].sort()) {
    run = previous && shift(previous, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }

  const week = Array.from({ length: 7 }, (_, i) => {
    const date = shift(today, i - 6);
    return { date, read: read.has(date), isToday: date === today };
  });

  return { current, best: Math.max(best, current), total: read.size, readToday, week };
}
