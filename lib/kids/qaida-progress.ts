import { activeKidId, QAIDA_PROGRESS_KEY } from "./progress";
import { subscribeProfiles } from "@/lib/profiles";

/**
 * Noorani Qaida progress in Noor World: the words a child has read right, kept only on this device and
 * separately for each child profile (a guest shares one). It lives beside the stage progress, not inside it,
 * because the stage count shown to grown-ups counts finished stages only.
 */

const CHANGE_EVENT = "dio-kids-qaida-change";

export const qaidaKeyFor = (kidId: string | null) => (kidId ? `${QAIDA_PROGRESS_KEY}:${kidId}` : QAIDA_PROGRESS_KEY);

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
const EMPTY: ReadonlySet<string> = new Set();
let cachedValue: ReadonlySet<string> = EMPTY;

function parse(raw: string | null): Set<string> {
  try {
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

/** Ids ("lesson:word") the active child has read right. The same set is returned until it changes. */
export function readQaidaDone(): ReadonlySet<string> {
  const key = qaidaKeyFor(activeKidId());
  const raw = readRaw(key);
  if (key === cachedKey && raw === cachedRaw) return cachedValue;
  cachedKey = key;
  cachedRaw = raw;
  cachedValue = parse(raw);
  return cachedValue;
}

/** The server render knows nothing about the device: always the same empty set */
export const serverQaidaDone = (): ReadonlySet<string> => EMPTY;

export function markQaidaDone(id: string) {
  const now = readQaidaDone();
  if (now.has(id)) return;
  const key = qaidaKeyFor(activeKidId());
  const raw = JSON.stringify([...now, id]);
  try {
    window.localStorage.setItem(key, raw);
  } catch {
    memory.set(key, raw);
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeQaida(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key?.startsWith(QAIDA_PROGRESS_KEY)) onChange();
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
