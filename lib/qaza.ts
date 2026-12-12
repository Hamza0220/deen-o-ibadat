import { readProfiles, subscribeProfiles } from "@/lib/profiles";

/**
 * Missed Ramadan fasts (qaza) still to make up, kept only on this device and never sent anywhere. Each grown-up
 * profile has its own list (the reason for a missed fast is private); without a grown-up profile chosen the device
 * has one list. A list entry is one missed fast: the Ramadan it belongs to (Hijri year), optionally which day, why
 * (only for the person themself), and whether it has been made up.
 */

export const QAZA_KEY = "dio:v1:qaza";
/** The Ramadan tracker's fasts (components/tracker/RamadanTracker.tsx): { "1447": { "3": "missed" } } */
const TRACKER_ROZA_KEY = "dio:v1:roza";
const CHANGE_EVENT = "dio-qaza-change";
const MAX_ENTRIES = 600;

export const REASONS = [
  { id: "illness", en: "Illness", ur: "بیماری", color: "#e07a5f" },
  { id: "travel", en: "Travel", ur: "سفر", color: "#3d9fd1" },
  { id: "period", en: "Monthly period", ur: "ماہواری", color: "#c86b98" },
  { id: "pregnancy", en: "Pregnancy or nursing", ur: "حمل یا دودھ پلانا", color: "#9a7bd1" },
  { id: "other", en: "Another reason", ur: "کوئی اور وجہ", color: "#8a8f98" },
] as const;
export type ReasonId = (typeof REASONS)[number]["id"];
const REASON_IDS = REASONS.map((r) => r.id) as readonly string[];

export type QazaEntry = {
  id: string;
  /** Hijri year of the Ramadan the fast was missed in; 0 when it is an older Ramadan or not known */
  year: number;
  /** Day of that Ramadan (1 to 30), when known */
  day?: number;
  reason: ReasonId;
  madeUp: boolean;
};
export type QazaState = { entries: QazaEntry[] };

const EMPTY: QazaState = { entries: [] };
export const serverQaza = (): QazaState | null => null;

/** Whose list this is: the chosen grown-up profile, or the device's own list. */
function ownerId(): string | null {
  const state = readProfiles();
  const active = state.profiles.find((p) => p.id === state.activeId);
  return active?.kind === "adult" ? active.id : null;
}
const keyFor = (owner: string | null) => (owner ? `${QAZA_KEY}:${owner}` : QAZA_KEY);

function parse(raw: string | null): QazaState {
  if (!raw) return EMPTY;
  try {
    const data = JSON.parse(raw) as Partial<QazaState>;
    const entries = (Array.isArray(data.entries) ? data.entries : [])
      .filter(
        (e): e is QazaEntry =>
          !!e &&
          typeof e.id === "string" &&
          Number.isInteger(e.year) &&
          e.year >= 0 &&
          REASON_IDS.includes(e.reason) &&
          typeof e.madeUp === "boolean",
      )
      .slice(0, MAX_ENTRIES)
      .map((e) => ({
        id: e.id,
        year: e.year,
        ...(Number.isInteger(e.day) && e.day! >= 1 && e.day! <= 30 ? { day: e.day } : {}),
        reason: e.reason,
        madeUp: e.madeUp,
      }));
    return { entries };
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
let cachedValue: QazaState = EMPTY;

/** The current list. The same object until it changes (safe for useSyncExternalStore). */
export function readQaza(): QazaState {
  const key = keyFor(ownerId());
  const raw = readRaw(key);
  if (key === cachedKey && raw === cachedRaw) return cachedValue;
  cachedKey = key;
  cachedRaw = raw;
  cachedValue = parse(raw);
  return cachedValue;
}

function save(next: QazaState) {
  const key = keyFor(ownerId());
  const raw = JSON.stringify({ entries: next.entries.slice(0, MAX_ENTRIES) });
  try {
    window.localStorage.setItem(key, raw);
  } catch {
    memory.set(key, raw);
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `q${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/** Adds `count` missed fasts of one Ramadan, all for the same reason. */
export function addMissed(year: number, reason: ReasonId, count: number) {
  const n = Math.min(Math.max(Math.floor(count), 1), 30);
  const now = readQaza();
  const added = Array.from({ length: n }, () => ({ id: newId(), year, reason, madeUp: false }));
  save({ entries: [...now.entries, ...added] });
}

export function toggleMadeUp(id: string) {
  const now = readQaza();
  save({ entries: now.entries.map((e) => (e.id === id ? { ...e, madeUp: !e.madeUp } : e)) });
}

export function setReason(id: string, reason: ReasonId) {
  const now = readQaza();
  save({ entries: now.entries.map((e) => (e.id === id ? { ...e, reason } : e)) });
}

export function removeEntry(id: string) {
  const now = readQaza();
  save({ entries: now.entries.filter((e) => e.id !== id) });
}

export function subscribeQaza(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key?.startsWith(QAZA_KEY) || event.key?.startsWith(TRACKER_ROZA_KEY)) onChange();
  };
  const offProfiles = subscribeProfiles(onChange); // switching grown-up shows their own list
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    offProfiles();
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** Removes a grown-up's list when their profile is removed. */
export function removeQazaFor(profileId: string) {
  try {
    window.localStorage.removeItem(`${QAZA_KEY}:${profileId}`);
  } catch {
    memory.delete(`${QAZA_KEY}:${profileId}`);
  }
}

/** Missed days marked in the Ramadan tracker (this profile / device) that are not in the list yet, by Hijri year. */
export function trackerMissed(state: QazaState): { year: number; days: number[] }[] {
  let data: Record<string, Record<string, string>> = {};
  const rozaKey = ownerId() ? `${TRACKER_ROZA_KEY}:${ownerId()}` : TRACKER_ROZA_KEY;
  try {
    data = JSON.parse(readRaw(rozaKey) ?? "{}") ?? {};
  } catch {
    return [];
  }
  const out: { year: number; days: number[] }[] = [];
  for (const [y, days] of Object.entries(data)) {
    const year = Number(y);
    if (!Number.isInteger(year) || !days || typeof days !== "object") continue;
    const listed = new Set(state.entries.filter((e) => e.year === year && e.day).map((e) => e.day));
    const missing = Object.entries(days)
      .filter(([d, mark]) => mark === "missed" && !listed.has(Number(d)))
      .map(([d]) => Number(d))
      .filter((d) => Number.isInteger(d) && d >= 1 && d <= 30)
      .sort((a, b) => a - b);
    if (missing.length) out.push({ year, days: missing });
  }
  return out.sort((a, b) => b.year - a.year);
}

/** Adds the tracker's missed days to the list (reason "another reason": the person can change it). */
export function addFromTracker() {
  const now = readQaza();
  const added = trackerMissed(now).flatMap(({ year, days }) =>
    days.map((day) => ({ id: newId(), year, day, reason: "other" as const, madeUp: false })),
  );
  if (added.length) save({ entries: [...now.entries, ...added] });
}

/** How many in all, how many made up, and the groups by Ramadan (newest first; older or unknown last). */
export function summary(state: QazaState) {
  const total = state.entries.length;
  const done = state.entries.filter((e) => e.madeUp).length;
  const years = [...new Set(state.entries.map((e) => e.year))].sort((a, b) => (a === 0 ? 1 : b === 0 ? -1 : b - a));
  const groups = years.map((year) => {
    const entries = state.entries
      .filter((e) => e.year === year)
      .sort((a, b) => (a.day ?? 99) - (b.day ?? 99));
    return { year, entries, done: entries.filter((e) => e.madeUp).length };
  });
  return { total, done, left: total - done, groups };
}
