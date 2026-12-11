import { NEKIYAN_KEY, activeKidId } from "./progress";
import { subscribeProfiles } from "@/lib/profiles";
import { localIso, shiftIso } from "./roza";

/**
 * The good deeds chart of Noor World, kept only on this device (no data about children leaves it). Each child
 * profile has its own chart; without a child profile the device has one shared ("guest") chart. A day is a local
 * calendar date (YYYY-MM-DD) holding the stickers the child earned that day. A missed day takes nothing away.
 */

const CHANGE_EVENT = "dio-kids-nekiyan-change";

/** The stickers a child can earn each day. Icons are drawn in components/kids/GoodDeeds.tsx. */
export const DEEDS = [
  { id: "taraweeh", en: "I prayed Taraweeh", ur: "میں نے تراویح پڑھی", color: "#c9a7ff" },
  { id: "salah", en: "I prayed my salah", ur: "میں نے نماز پڑھی", color: "#7fd3ff" },
  { id: "surah", en: "I read a surah", ur: "میں نے سورت پڑھی", color: "#ffd86b" },
  { id: "learnt", en: "I learnt a surah by heart", ur: "میں نے سورت یاد کی", color: "#5fd3a0" },
  { id: "iftar", en: "I helped at iftar", ur: "میں نے افطار میں مدد کی", color: "#ff9e7a" },
  { id: "sadqa", en: "I gave sadqa", ur: "میں نے صدقہ دیا", color: "#f39bb0" },
  { id: "dua", en: "I made dua at iftar", ur: "میں نے افطار پر دعا کی", color: "#9fe3a8" },
  { id: "kind", en: "I was kind to someone", ur: "میں نے کسی سے اچھا سلوک کیا", color: "#ffcf7a" },
] as const;

export type DeedId = (typeof DEEDS)[number]["id"];
const DEED_IDS = DEEDS.map((d) => d.id) as readonly string[];

export type NekiyanState = {
  /** Stickers by day: { "2027-02-08": ["taraweeh", "surah"] } */
  days: Record<string, DeedId[]>;
  /** The child has opened their Eid card */
  eidOpened: boolean;
};

const EMPTY: NekiyanState = { days: {}, eidOpened: false };
export const serverNekiyan = (): NekiyanState => EMPTY;

const keyFor = (kidId: string | null) => (kidId ? `${NEKIYAN_KEY}:${kidId}` : NEKIYAN_KEY);
const ISO = /^\d{4}-\d{2}-\d{2}$/;

function parse(raw: string | null): NekiyanState {
  if (!raw) return EMPTY;
  try {
    const data = JSON.parse(raw) as Partial<NekiyanState>;
    const days: Record<string, DeedId[]> = {};
    for (const [day, list] of Object.entries(data.days ?? {})) {
      if (!ISO.test(day) || !Array.isArray(list)) continue;
      const clean = [...new Set(list.filter((x): x is DeedId => typeof x === "string" && DEED_IDS.includes(x)))];
      if (clean.length) days[day] = clean;
    }
    return { days, eidOpened: data.eidOpened === true };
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
let cachedValue: NekiyanState = EMPTY;

/** The active child's chart. The same object until it changes (safe for useSyncExternalStore). */
export function readNekiyan(): NekiyanState {
  const key = keyFor(activeKidId());
  const raw = readRaw(key);
  if (key === cachedKey && raw === cachedRaw) return cachedValue;
  cachedKey = key;
  cachedRaw = raw;
  cachedValue = parse(raw);
  return cachedValue;
}

/** One child's chart (for the grown-ups' view of the family) */
export function readNekiyanFor(kidId: string): NekiyanState {
  return parse(readRaw(keyFor(kidId)));
}

function save(next: NekiyanState) {
  const key = keyFor(activeKidId());
  const raw = JSON.stringify(next);
  try {
    window.localStorage.setItem(key, raw);
  } catch {
    memory.set(key, raw);
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Adds or removes one sticker on one day. */
export function toggleDeed(day: string, deed: DeedId) {
  if (!ISO.test(day)) return;
  const now = readNekiyan();
  const list = now.days[day] ?? [];
  const nextList = list.includes(deed) ? list.filter((d) => d !== deed) : [...list, deed];
  const days = { ...now.days };
  if (nextList.length) days[day] = nextList;
  else delete days[day];
  save({ ...now, days });
}

export function markEidOpened() {
  const now = readNekiyan();
  if (!now.eidOpened) save({ ...now, eidOpened: true });
}

export function subscribeNekiyan(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key?.startsWith(NEKIYAN_KEY)) onChange();
  };
  const offProfiles = subscribeProfiles(onChange); // switching child shows that child's chart
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    offProfiles();
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** Total stickers, and how many of each. */
export function tally(state: NekiyanState): { total: number; byDeed: Record<DeedId, number> } {
  const byDeed = Object.fromEntries(DEEDS.map((d) => [d.id, 0])) as Record<DeedId, number>;
  let total = 0;
  for (const list of Object.values(state.days)) {
    for (const deed of list) {
      byDeed[deed] += 1;
      total += 1;
    }
  }
  return { total, byDeed };
}

/** The 30 days of Ramadan as dates, from the first Taraweeh night (the first fast is the next day). */
export function ramadanDays(firstNightIso: string): string[] {
  return Array.from({ length: 30 }, (_, i) => shiftIso(firstNightIso, i + 1));
}

/**
 * The earliest day Eid ul Fitr can be: after 29 fasts. The Eid card opens from then. (The real day follows the
 * moon; one day later if Ramadan has 30 days.)
 */
export const eidDay = (firstNightIso: string) => shiftIso(firstNightIso, 30);

export { localIso, shiftIso };
