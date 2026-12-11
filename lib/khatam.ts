/**
 * Family khatam: shared types, and the keys this device keeps. Safe for client and server (no secrets).
 *
 * On the server the circle and its juz live in Supabase (supabase/migrations/0003_khatam.sql). On this device we
 * keep only what lets this person act again later: the circles they started or joined (id and title), the
 * starter's key, and a key for each juz they took. Keys are random; the server stores only their hashes.
 */

export const JUZ_COUNT = 30;

export type KhatamCircle = { id: string; title: string; first_name: string | null; rounds_done: number; created_at: string };
export type KhatamJuz = { juz: number; first_name: string; status: "taken" | "read" };
export type KhatamView = { circle: KhatamCircle; juz: KhatamJuz[] };

export type MyCircle = {
  id: string;
  title: string;
  /** The starter's key, when this device started the circle */
  admin?: string;
  /** Keys for the juz this device took: { "7": "key" } */
  juz: Record<string, string>;
};

const MINE_KEY = "dio:v1:khatam-circles";
const CHANGE_EVENT = "dio-khatam-circles-change";
const MAX_CIRCLES = 30;

let cachedRaw: string | null | undefined;
let cachedValue: MyCircle[] = [];

function parse(raw: string | null): MyCircle[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw) as unknown;
    if (!Array.isArray(data)) return [];
    return data
      .filter(
        (c): c is MyCircle =>
          !!c && typeof c.id === "string" && typeof c.title === "string" && !!c.juz && typeof c.juz === "object",
      )
      .slice(0, MAX_CIRCLES)
      .map((c) => ({
        id: c.id,
        title: c.title.slice(0, 60),
        ...(typeof c.admin === "string" ? { admin: c.admin } : {}),
        juz: Object.fromEntries(Object.entries(c.juz).filter(([, v]) => typeof v === "string")),
      }));
  } catch {
    return [];
  }
}

/** The circles this device knows. The same array until it changes (safe for useSyncExternalStore). */
export function readMyCircles(): MyCircle[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(MINE_KEY);
  } catch {
    return cachedValue;
  }
  if (raw === cachedRaw) return cachedValue;
  cachedRaw = raw;
  cachedValue = parse(raw);
  return cachedValue;
}

export const serverMyCircles = (): MyCircle[] | null => null;

function save(next: MyCircle[]) {
  const raw = JSON.stringify(next.slice(0, MAX_CIRCLES));
  try {
    window.localStorage.setItem(MINE_KEY, raw);
  } catch {
    cachedRaw = raw;
    cachedValue = next;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeMyCircles(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === MINE_KEY) onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** Adds or updates a circle (newest first), merging keys. */
export function rememberCircle(id: string, title: string, keys: { admin?: string; juz?: Record<string, string> } = {}) {
  const now = readMyCircles();
  const old = now.find((c) => c.id === id);
  const admin = keys.admin ?? old?.admin;
  const merged: MyCircle = { id, title, ...(admin ? { admin } : {}), juz: { ...old?.juz, ...keys.juz } };
  save([merged, ...now.filter((c) => c.id !== id)]);
}

/** Forgets this device's key for one juz (after it is given back). */
export function forgetJuz(id: string, juz: number) {
  save(
    readMyCircles().map((c) =>
      c.id === id ? { ...c, juz: Object.fromEntries(Object.entries(c.juz).filter(([k]) => k !== String(juz))) } : c,
    ),
  );
}

/** Forgets the juz keys of a circle (a new round has begun). */
export function forgetAllJuz(id: string) {
  save(readMyCircles().map((c) => (c.id === id ? { ...c, juz: {} } : c)));
}

export function forgetCircle(id: string) {
  save(readMyCircles().filter((c) => c.id !== id));
}
