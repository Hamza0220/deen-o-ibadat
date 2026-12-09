import { ROZA_KEY, activeKidId } from "./progress";
import { subscribeProfiles } from "@/lib/profiles";

/**
 * The roza diary of Noor World, kept only on this device (no data about children leaves it). Each child profile
 * has their own days, streak and rewards; without a child profile the device has one shared ("guest") diary.
 * A day is a local calendar date (YYYY-MM-DD). Rewards are worked out from the days, never from a score that can
 * be lost: a missed day takes nothing away.
 */

const CHANGE_EVENT = "dio-kids-roza-change";

export type RozaState = {
  /** Days the child fasted, oldest first, no duplicates */
  days: string[];
  /** Rewards the child has already been shown and collected */
  seen: string[];
};

const EMPTY: RozaState = { days: [], seen: [] };
export const serverRoza = (): RozaState => EMPTY;

const keyFor = (kidId: string | null) => (kidId ? `${ROZA_KEY}:${kidId}` : ROZA_KEY);
const strings = (value: unknown) => (Array.isArray(value) ? value.filter((x): x is string => typeof x === "string") : []);
const ISO = /^\d{4}-\d{2}-\d{2}$/;

function parse(raw: string | null): RozaState {
  if (!raw) return EMPTY;
  try {
    const data = JSON.parse(raw) as Partial<RozaState>;
    return { days: [...new Set(strings(data.days).filter((d) => ISO.test(d)))].sort(), seen: strings(data.seen) };
  } catch {
    return EMPTY;
  }
}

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
let cachedValue: RozaState = EMPTY;

/** The active child's diary. The same object until it changes (safe for useSyncExternalStore). */
export function readRoza(): RozaState {
  const key = keyFor(activeKidId());
  const raw = readRaw(key);
  if (key === cachedKey && raw === cachedRaw) return cachedValue;
  cachedKey = key;
  cachedRaw = raw;
  cachedValue = parse(raw);
  return cachedValue;
}

/** One child's diary (for the grown-ups' view of the family) */
export function readRozaFor(kidId: string): RozaState {
  return parse(readRaw(keyFor(kidId)));
}

function save(next: RozaState) {
  const key = keyFor(activeKidId());
  const raw = JSON.stringify(next);
  try {
    window.localStorage.setItem(key, raw);
  } catch {
    memory.set(key, raw);
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function markRoza(day: string) {
  const now = readRoza();
  if (ISO.test(day) && !now.days.includes(day)) save({ ...now, days: [...now.days, day].sort() });
}

export function unmarkRoza(day: string) {
  const now = readRoza();
  if (now.days.includes(day)) save({ ...now, days: now.days.filter((d) => d !== day) });
}

export function markRewardSeen(ids: string[]) {
  const now = readRoza();
  const fresh = ids.filter((id) => !now.seen.includes(id));
  if (fresh.length) save({ ...now, seen: [...now.seen, ...fresh] });
}

export function subscribeRoza(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key?.startsWith(ROZA_KEY)) onChange();
  };
  const offProfiles = subscribeProfiles(onChange); // switching child shows that child's diary
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    offProfiles();
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** The reader's local date as YYYY-MM-DD */
export function localIso(date: Date = new Date()): string {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

export function shiftIso(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return localIso(new Date(y, m - 1, d + days));
}

/**
 * The run of days in a row that ends today, or yesterday (so a child who has not marked today yet still sees
 * their streak). Zero when the last roza was earlier.
 */
export function streakOf(days: string[], today: string): number {
  const set = new Set(days);
  let cursor = set.has(today) ? today : shiftIso(today, -1);
  let run = 0;
  while (set.has(cursor)) {
    run += 1;
    cursor = shiftIso(cursor, -1);
  }
  return run;
}

/** The longest run of days in a row, ever */
export function bestStreak(days: string[]): number {
  let best = 0;
  let run = 0;
  let previous = "";
  for (const day of days) {
    run = previous && shiftIso(previous, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }
  return best;
}

export type Reward = {
  id: string;
  en: string;
  ur: string;
  /** What to do to get it, in the child's words */
  hintEn: string;
  hintUr: string;
  kind: "count" | "streak";
  need: number;
  color: string;
  /** The Phosphor icon name drawn on the badge (see RozaDiary) */
  icon: "star" | "lamp" | "moon" | "sun" | "medal" | "trophy" | "flame" | "crown";
};

export const REWARDS: readonly Reward[] = [
  { id: "c1", en: "First Roza", ur: "پہلا روزہ", hintEn: "Keep your first roza", hintUr: "اپنا پہلا روزہ رکھیں", kind: "count", need: 1, color: "#ffd86b", icon: "star" },
  { id: "c3", en: "Three Stars", ur: "تین ستارے", hintEn: "Keep 3 rozas", hintUr: "تین روزے رکھیں", kind: "count", need: 3, color: "#7fd3ff", icon: "star" },
  { id: "s3", en: "Steady Star", ur: "مسلسل ستارہ", hintEn: "3 rozas in a row", hintUr: "لگاتار تین روزے", kind: "streak", need: 3, color: "#ff9e7a", icon: "flame" },
  { id: "c5", en: "Little Lantern", ur: "ننھی قندیل", hintEn: "Keep 5 rozas", hintUr: "پانچ روزے رکھیں", kind: "count", need: 5, color: "#ffcf7a", icon: "lamp" },
  { id: "c7", en: "Week of Light", ur: "نور کا ہفتہ", hintEn: "Keep 7 rozas", hintUr: "سات روزے رکھیں", kind: "count", need: 7, color: "#5fd3a0", icon: "sun" },
  { id: "s7", en: "Seven in a Row", ur: "لگاتار سات", hintEn: "7 rozas in a row", hintUr: "لگاتار سات روزے", kind: "streak", need: 7, color: "#f39bb0", icon: "flame" },
  { id: "c10", en: "Ten Lights", ur: "دس چراغ", hintEn: "Keep 10 rozas", hintUr: "دس روزے رکھیں", kind: "count", need: 10, color: "#c9a7ff", icon: "medal" },
  { id: "c15", en: "Half Moon", ur: "آدھا چاند", hintEn: "Keep 15 rozas", hintUr: "پندرہ روزے رکھیں", kind: "count", need: 15, color: "#b8c6ff", icon: "moon" },
  { id: "c20", en: "Golden Crescent", ur: "سنہری ہلال", hintEn: "Keep 20 rozas", hintUr: "بیس روزے رکھیں", kind: "count", need: 20, color: "#f5c451", icon: "moon" },
  { id: "c25", en: "Nearly There", ur: "منزل قریب", hintEn: "Keep 25 rozas", hintUr: "پچیس روزے رکھیں", kind: "count", need: 25, color: "#3cc6b4", icon: "trophy" },
  { id: "c30", en: "Full Moon", ur: "پورا چاند", hintEn: "Keep 30 rozas", hintUr: "تیس روزے رکھیں", kind: "count", need: 30, color: "#fff3c4", icon: "crown" },
];

export type RewardStatus = Reward & { unlocked: boolean; have: number };

export function rewardsFor(state: RozaState, today: string): RewardStatus[] {
  const count = state.days.length;
  const best = Math.max(bestStreak(state.days), streakOf(state.days, today));
  return REWARDS.map((r) => {
    const have = r.kind === "count" ? count : best;
    return { ...r, have, unlocked: have >= r.need };
  });
}

/** Noor stars: 5 for each roza and 10 for each reward. Only ever goes up as days are added. */
export function noorStars(state: RozaState, today: string): number {
  return state.days.length * 5 + rewardsFor(state, today).filter((r) => r.unlocked).length * 10;
}
