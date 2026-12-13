import { adultKey, subscribeProfiles } from "./profiles";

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

/* --------------------- Masjid Taraweeh Pace (30 / 27 / 20 nights) --------------------- */

export const MASJID_PACES = [30, 27, 20] as const;
export type MasjidPace = (typeof MASJID_PACES)[number];
export const MASJID_PACE_KEY = "dio:v1:masjid-pace";
export const MASJID_PACE_EVENT = "dio-masjid-pace-change";

export function readMasjidPace(): MasjidPace {
  try {
    const raw = Number(window.localStorage.getItem(adultKey(MASJID_PACE_KEY)));
    return raw === 27 || raw === 20 ? raw : 30;
  } catch {
    return 30;
  }
}

export function saveMasjidPace(pace: MasjidPace): void {
  try {
    const key = adultKey(MASJID_PACE_KEY);
    if (pace === 30) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, String(pace));
  } catch {
    // Storage blocked.
  }
  window.dispatchEvent(new Event(MASJID_PACE_EVENT));
}

export function subscribeMasjidPace(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key.startsWith(MASJID_PACE_KEY)) onChange();
  };
  const offProfiles = subscribeProfiles(onChange);
  window.addEventListener(MASJID_PACE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    offProfiles();
    window.removeEventListener(MASJID_PACE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export type MasjidNightPortion = {
  night: number;
  pace: MasjidPace;
  /** The juz where this masjid night's recitation begins (1..30) */
  primaryJuz: number;
  /** A second juz entered on this same night when pace is 27 or 20 (e.g. Juz 2), or null */
  secondJuz: number | null;
  /** True on the night the Quran khatam finishes (night 30, 27, or 20) */
  isKhatamNight: boolean;
  /** True on nights after an early khatam (nights 28–30 for 27-night pace, or 21–30 for 20-night pace) */
  afterKhatam: boolean;
  summaryEn: string;
  summaryUr: string;
};

/**
 * Maps a Ramadan night (1..30) to the juz portion recited at the reader's masjid
 * under a 30-night (1 juz), 27-night (~1.11 juz, Khatam on 27th night), or 20-night (1.5 juz) schedule.
 */
export function masjidPortionForNight(night: number, pace: MasjidPace): MasjidNightPortion {
  const safeNight = Math.min(30, Math.max(1, Math.floor(night)));
  if (pace === 30) {
    return {
      night: safeNight,
      pace: 30,
      primaryJuz: safeNight,
      secondJuz: null,
      isKhatamNight: safeNight === 30,
      afterKhatam: false,
      summaryEn: `Juz ${safeNight} (1 juz per night)`,
      summaryUr: `پارہ ${safeNight} (روزانہ ۱ پارہ)`,
    };
  }

  if (safeNight > pace) {
    return {
      night: safeNight,
      pace,
      primaryJuz: 30,
      secondJuz: null,
      isKhatamNight: false,
      afterKhatam: true,
      summaryEn: `Khatam completed on Night ${pace} · short surahs in Taraweeh`,
      summaryUr: `ختمِ قرآن شب ${pace} کو مکمل · تراویح میں مختصر سورتیں`,
    };
  }

  // Exact fractional juz span [startJuzFloat, endJuzFloat] over 30 juz across `pace` nights.
  const startFloat = ((safeNight - 1) * 30) / pace;
  const endFloat = (safeNight * 30) / pace;
  const eps = 1e-6;
  const primaryJuz = Math.min(30, Math.floor(startFloat + eps) + 1);
  const endJuz = Math.min(30, Math.ceil(endFloat - eps));
  const secondJuz = endJuz > primaryJuz ? endJuz : null;
  const isKhatamNight = safeNight === pace;

  if (pace === 20) {
    const startsMid = Math.abs((startFloat % 1) - 0.5) < 0.05;
    const endsMid = Math.abs((endFloat % 1) - 0.5) < 0.05;
    const summaryEn = startsMid
      ? `2nd half of Juz ${primaryJuz} & full Juz ${endJuz} (1½ juz)${isKhatamNight ? " · Khatam night" : ""}`
      : endsMid
        ? `Full Juz ${primaryJuz} & 1st half of Juz ${endJuz} (1½ juz)`
        : `Juz ${primaryJuz} to Juz ${endJuz}`;
    const summaryUr = startsMid
      ? `پارہ ${primaryJuz} کا نصف آخر اور مکمل پارہ ${endJuz} (ڈیڑھ پارہ)${isKhatamNight ? " · شبِ ختم" : ""}`
      : endsMid
        ? `مکمل پارہ ${primaryJuz} اور پارہ ${endJuz} کا پہلا نصف (ڈیڑھ پارہ)`
        : `پارہ ${primaryJuz} تا ${endJuz}`;
    return {
      night: safeNight,
      pace,
      primaryJuz,
      secondJuz,
      isKhatamNight,
      afterKhatam: false,
      summaryEn,
      summaryUr,
    };
  }

  // 27-night pace (30/27 = 1 and 1/9 juz per night; finishes on the 27th night)
  const summaryEn = secondJuz
    ? `Juz ${primaryJuz} into Juz ${secondJuz} (27-night pace)${isKhatamNight ? " · Khatam night" : ""}`
    : `Final portion of Juz ${primaryJuz}${isKhatamNight ? " · 27th Night Khatam" : ""}`;
  const summaryUr = secondJuz
    ? `پارہ ${primaryJuz} اور پارہ ${secondJuz} کا ابتدائی حصہ (۲۷ شب ختم)`
    : `پارہ ${primaryJuz} کا آخری حصہ${isKhatamNight ? " · شبِ ۲۷ ختمِ قرآن" : ""}`;

  return {
    night: safeNight,
    pace: 27,
    primaryJuz,
    secondJuz,
    isKhatamNight,
    afterKhatam: false,
    summaryEn,
    summaryUr,
  };
}
