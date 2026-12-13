/**
 * Family profiles: grown-ups and children who share this device. Kept only on this device (localStorage),
 * never sent anywhere, so no data about children leaves it (BuildGood rule). A profile is just a short name,
 * an avatar icon (no faces) and its kind. Each child has their own Noor World progress (lib/kids/progress.ts).
 * "Clear my data on this device" in Settings removes it, like every other dio: key.
 */

export const PROFILES_KEY = "dio:v1:profiles";
const CHANGE_EVENT = "dio-profiles-change";
export const NAME_MAX = 24;
export const PROFILES_MAX = 8;

export type ProfileKind = "adult" | "kid";

/** Avatar icons: things from nature and the night sky, never people or faces */
export const AVATARS = ["moon", "star", "sun", "lamp", "tree", "flower", "bird", "leaf", "planet", "feather", "book", "drop"] as const;
export type AvatarId = (typeof AVATARS)[number];

export const AVATAR_COLORS: Record<AvatarId, string> = {
  moon: "#f5c451",
  star: "#ffd86b",
  sun: "#ff9e7a",
  lamp: "#ffcf7a",
  tree: "#5fd3a0",
  flower: "#f39bb0",
  bird: "#7fd3ff",
  leaf: "#9fe3a8",
  planet: "#c9a7ff",
  feather: "#b8c6ff",
  book: "#ffb86b",
  drop: "#3cc6b4",
};

export type Profile = { id: string; kind: ProfileKind; name: string; avatar: AvatarId };
export type ProfilesState = { profiles: Profile[]; activeId: string | null };

const EMPTY: ProfilesState = { profiles: [], activeId: null };

let cachedRaw: string | null | undefined;
let cachedValue: ProfilesState = EMPTY;

function isAvatar(value: unknown): value is AvatarId {
  return typeof value === "string" && (AVATARS as readonly string[]).includes(value);
}

/** Only well-formed profiles survive a read: storage can be edited by hand. */
function parse(raw: string | null): ProfilesState {
  if (!raw) return EMPTY;
  try {
    const data = JSON.parse(raw) as Partial<ProfilesState>;
    const profiles = (Array.isArray(data.profiles) ? data.profiles : [])
      .filter(
        (p): p is Profile =>
          !!p &&
          typeof p.id === "string" &&
          (p.kind === "adult" || p.kind === "kid") &&
          typeof p.name === "string" &&
          isAvatar(p.avatar),
      )
      .slice(0, PROFILES_MAX)
      .map((p) => ({ id: p.id, kind: p.kind, name: p.name.slice(0, NAME_MAX), avatar: p.avatar }));
    const activeId = profiles.some((p) => p.id === data.activeId) ? (data.activeId as string) : null;
    return { profiles, activeId };
  } catch {
    return EMPTY;
  }
}

/** The saved profiles. Returns the same object until they change (safe for useSyncExternalStore). */
export function readProfiles(): ProfilesState {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(PROFILES_KEY);
  } catch {
    return cachedValue; // storage blocked: profiles last only while the page is open
  }
  if (raw === cachedRaw) return cachedValue;
  cachedRaw = raw;
  cachedValue = parse(raw);
  return cachedValue;
}

export const serverProfiles = (): ProfilesState | null => null;

function save(next: ProfilesState) {
  try {
    window.localStorage.setItem(PROFILES_KEY, JSON.stringify(next));
  } catch {
    cachedRaw = JSON.stringify(next);
    cachedValue = next;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeProfiles(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === PROFILES_KEY) onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function activeProfile(state: ProfilesState | null): Profile | null {
  return state?.profiles.find((p) => p.id === state.activeId) ?? null;
}

/** Personal worship record keys that belong separately to each grown-up profile on this device. */
export const ADULT_DATA_KEYS = [
  "dio:v1:bookmarks",
  "dio:v1:last-read",
  "dio:v1:khatam",
  "dio:v1:khatam-goal",
  "dio:v1:masjid-pace",
  "dio:v1:roza",
  "dio:v1:qaza",
  "dio:v1:tasbeeh",
  "dio:v1:asaan-tasbeeh",
  "dio:v1:hadith-days",
  "dio:v1:words",
] as const;

/** ID of the currently active grown-up profile, or null when in guest mode / child mode. */
export function activeAdultId(): string | null {
  const state = readProfiles();
  const active = state.profiles.find((p) => p.id === state.activeId);
  return active?.kind === "adult" ? active.id : null;
}

/** Storage key scoped to the active grown-up profile (falls back to baseKey when no adult profile is active). */
export function adultKey(baseKey: string): string {
  const id = activeAdultId();
  return id ? `${baseKey}:${id}` : baseKey;
}

/**
 * When the very first grown-up profile is added on a device, move any existing guest records
 * into that profile so their earlier reading, bookmarks and fasts are kept, while the next
 * grown-up added starts with a clean slate.
 */
export function adoptGuestAdultData(adultId: string): void {
  try {
    for (const base of ADULT_DATA_KEYS) {
      const guest = window.localStorage.getItem(base);
      const target = `${base}:${adultId}`;
      if (guest && !window.localStorage.getItem(target)) {
        window.localStorage.setItem(target, guest);
        window.localStorage.removeItem(base);
      }
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Storage blocked: nothing to move.
  }
}

/** Removes all personal worship records belonging to a deleted grown-up profile. */
export function removeAdultData(adultId: string): void {
  try {
    for (const base of ADULT_DATA_KEYS) {
      window.localStorage.removeItem(`${base}:${adultId}`);
    }
  } catch {
    // Storage blocked.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export function cleanName(name: string): string {
  return name.replace(/\s+/g, " ").trim().slice(0, NAME_MAX);
}

/**
 * Adds a profile. A grown-up's new profile becomes the active one; a child's does not (the parent adding a
 * child is still the one using the app; the child's turn starts from "Start learning" or Noor World's
 * "who is learning?"). Returns the profile, or null when the name is empty or the list is full.
 */
export function addProfile(kind: ProfileKind, name: string, avatar: AvatarId): Profile | null {
  const now = readProfiles();
  const clean = cleanName(name);
  if (!clean || now.profiles.length >= PROFILES_MAX) return null;
  const profile: Profile = { id: newId(), kind, name: clean, avatar };
  const activeId = kind === "adult" ? profile.id : now.activeId;
  save({ profiles: [...now.profiles, profile], activeId });
  return profile;
}

export function updateProfile(id: string, changes: Partial<Pick<Profile, "name" | "avatar">>) {
  const now = readProfiles();
  const name = changes.name === undefined ? undefined : cleanName(changes.name);
  if (name === "") return;
  save({
    ...now,
    profiles: now.profiles.map((p) =>
      p.id === id ? { ...p, ...(name ? { name } : {}), ...(changes.avatar ? { avatar: changes.avatar } : {}) } : p,
    ),
  });
}

export function removeProfile(id: string) {
  const now = readProfiles();
  save({ profiles: now.profiles.filter((p) => p.id !== id), activeId: now.activeId === id ? null : now.activeId });
}

export function setActiveProfile(id: string | null) {
  const now = readProfiles();
  if (now.activeId !== id) save({ ...now, activeId: id });
}
