import type { PrayerKey } from "@/lib/prayer";

/**
 * Settings for the prayer-time alert (components/prayer/AdhanAlerts.tsx), saved on this device only.
 *
 * The adhan itself is a recording of a muezzin that the app is free to play: never a computer voice. Put the
 * files in public/audio/adhan/ and fill in ADHAN_VOICE (with the muezzin's name and where it is licensed from);
 * while it is null the alert is a banner, a vibration and a notification, and no sound is promised.
 */

export const ADHAN_VOICE: { by: string; file: string; fajrFile?: string } | null = {
  by: "Adam-synagda (Wikimedia Commons, CC0)",
  file: "/audio/adhan/adhan.mp3",
};

export const ADHAN_KEY = "dio:v1:adhan";
export const ADHAN_EVENT = "dio-adhan-change";
export const ADHAN_TEST_EVENT = "dio-adhan-test";
export const SEHRI_TEST_EVENT = "dio-sehri-test";

/** The five prayers an alert can be set for (sunrise is not a prayer) */
export const ALERT_PRAYERS = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const satisfies readonly PrayerKey[];
export type AlertPrayer = (typeof ALERT_PRAYERS)[number];

export const PRE_SEHRI_OPTIONS = [0, 15, 20, 30] as const;
export type PreSehriMinutes = (typeof PRE_SEHRI_OPTIONS)[number];

export type AdhanSettings = {
  on: boolean;
  sound: boolean;
  notify: boolean;
  prayers: Record<AlertPrayer, boolean>;
  /** Minutes before Fajr (Sehri end) to show a pre-Sehri alert; 0 = off */
  preSehriMinutes: PreSehriMinutes;
};

export const DEFAULT_ADHAN: AdhanSettings = {
  on: false,
  sound: true,
  notify: false,
  prayers: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
  preSehriMinutes: 0,
};

/** How long the banner stays after the time enters, if nobody closes it */
export const ALERT_WINDOW_MS = 3 * 60 * 1000;

export function adhanUrl(prayer: AlertPrayer): string | null {
  if (!ADHAN_VOICE) return null;
  return prayer === "fajr" && ADHAN_VOICE.fajrFile ? ADHAN_VOICE.fajrFile : ADHAN_VOICE.file;
}

export function parseAdhan(raw: string): AdhanSettings {
  try {
    const value = JSON.parse(raw || "{}") as Partial<AdhanSettings>;
    const mins = Number(value.preSehriMinutes);
    const preSehriMinutes: PreSehriMinutes = (PRE_SEHRI_OPTIONS as readonly number[]).includes(mins)
      ? (mins as PreSehriMinutes)
      : 0;
    return {
      on: value.on === true,
      sound: value.sound !== false,
      notify: value.notify === true,
      prayers: { ...DEFAULT_ADHAN.prayers, ...(value.prayers ?? {}) },
      preSehriMinutes,
    };
  } catch {
    return DEFAULT_ADHAN;
  }
}

export function readAdhanRaw(): string {
  try {
    return window.localStorage.getItem(ADHAN_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveAdhan(settings: AdhanSettings): void {
  try {
    window.localStorage.setItem(ADHAN_KEY, JSON.stringify(settings));
  } catch {
    // Storage blocked: the choice still applies until the page is closed.
  }
  window.dispatchEvent(new Event(ADHAN_EVENT));
}

export function subscribeAdhan(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === ADHAN_KEY) onChange();
  };
  window.addEventListener(ADHAN_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(ADHAN_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}
