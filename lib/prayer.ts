/**
 * Prayer times, Sehri/Iftar and Qibla, calculated on the device with adhan-js
 * (MIT, github.com/batoulapps/adhan-js). Pure astronomy: no religious text and
 * no server. The reader's place and choices are kept in localStorage only.
 */
import {
  CalculationMethod,
  Coordinates,
  HighLatitudeRule,
  Madhab,
  PrayerTimes,
  Qibla,
  type CalculationParameters,
} from "adhan";

export const PRAYER_KEY = "dio:v1:prayer";
export const PRAYER_EVENT = "dio-prayer-change";

export type Place = { name: string; lat: number; lng: number; tz: string };

/** Major cities (coordinates of the city centre). Pakistan first, as most readers are there. */
export const CITIES: Place[] = [
  { name: "Karachi", lat: 24.8607, lng: 67.0011, tz: "Asia/Karachi" },
  { name: "Lahore", lat: 31.5204, lng: 74.3587, tz: "Asia/Karachi" },
  { name: "Islamabad", lat: 33.6844, lng: 73.0479, tz: "Asia/Karachi" },
  { name: "Rawalpindi", lat: 33.5651, lng: 73.0169, tz: "Asia/Karachi" },
  { name: "Faisalabad", lat: 31.4504, lng: 73.135, tz: "Asia/Karachi" },
  { name: "Multan", lat: 30.1575, lng: 71.5249, tz: "Asia/Karachi" },
  { name: "Hyderabad", lat: 25.396, lng: 68.3578, tz: "Asia/Karachi" },
  { name: "Peshawar", lat: 34.0151, lng: 71.5249, tz: "Asia/Karachi" },
  { name: "Quetta", lat: 30.1798, lng: 66.975, tz: "Asia/Karachi" },
  { name: "Gujranwala", lat: 32.1877, lng: 74.1945, tz: "Asia/Karachi" },
  { name: "Sialkot", lat: 32.4945, lng: 74.5229, tz: "Asia/Karachi" },
  { name: "Sukkur", lat: 27.7052, lng: 68.8574, tz: "Asia/Karachi" },
  { name: "Makkah", lat: 21.4225, lng: 39.8262, tz: "Asia/Riyadh" },
  { name: "Madinah", lat: 24.4672, lng: 39.6111, tz: "Asia/Riyadh" },
  { name: "Dubai", lat: 25.2048, lng: 55.2708, tz: "Asia/Dubai" },
  { name: "Doha", lat: 25.2854, lng: 51.531, tz: "Asia/Qatar" },
  { name: "London", lat: 51.5074, lng: -0.1278, tz: "Europe/London" },
  { name: "New York", lat: 40.7128, lng: -74.006, tz: "America/New_York" },
  { name: "Toronto", lat: 43.6532, lng: -79.3832, tz: "America/Toronto" },
];

export const METHODS = {
  Karachi: "University of Islamic Sciences, Karachi",
  MuslimWorldLeague: "Muslim World League",
  UmmAlQura: "Umm al-Qura, Makkah",
  Dubai: "Dubai",
  Egyptian: "Egyptian General Authority",
  NorthAmerica: "ISNA (North America)",
  MoonsightingCommittee: "Moonsighting Committee",
} as const;
export type MethodKey = keyof typeof METHODS;

export type AsrSchool = "hanafi" | "shafi";

export type PrayerSettings = { place: Place; method: MethodKey; asr: AsrSchool };

/** Pakistan defaults: Karachi city, Karachi method, Hanafi Asr. */
export const DEFAULT_SETTINGS: PrayerSettings = { place: CITIES[0], method: "Karachi", asr: "hanafi" };

export function readPrayerRaw(): string {
  try {
    return window.localStorage.getItem(PRAYER_KEY) ?? "";
  } catch {
    return "";
  }
}

function isPlace(value: unknown): value is Place {
  const p = value as Place;
  return (
    !!p &&
    typeof p.name === "string" &&
    Number.isFinite(p.lat) &&
    Math.abs(p.lat) <= 90 &&
    Number.isFinite(p.lng) &&
    Math.abs(p.lng) <= 180 &&
    typeof p.tz === "string"
  );
}

export function parsePrayerSettings(raw: string): PrayerSettings {
  try {
    const value = JSON.parse(raw) as Partial<PrayerSettings>;
    return {
      place: isPlace(value.place) ? value.place : DEFAULT_SETTINGS.place,
      method: value.method && value.method in METHODS ? value.method : DEFAULT_SETTINGS.method,
      asr: value.asr === "shafi" ? "shafi" : "hanafi",
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Saves the settings. Returns false if this browser cannot save (private mode). */
export function savePrayerSettings(settings: PrayerSettings): boolean {
  try {
    window.localStorage.setItem(PRAYER_KEY, JSON.stringify(settings));
    window.dispatchEvent(new Event(PRAYER_EVENT));
    return true;
  } catch {
    return false;
  }
}

export function subscribePrayer(onChange: () => void) {
  const onStorage = (event: StorageEvent) => event.key === PRAYER_KEY && onChange();
  window.addEventListener(PRAYER_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(PRAYER_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export const PRAYERS = [
  { key: "fajr", en: "Fajr", ur: "فجر" },
  { key: "sunrise", en: "Sunrise", ur: "طلوعِ آفتاب" },
  { key: "dhuhr", en: "Dhuhr", ur: "ظہر" },
  { key: "asr", en: "Asr", ur: "عصر" },
  { key: "maghrib", en: "Maghrib", ur: "مغرب" },
  { key: "isha", en: "Isha", ur: "عشاء" },
] as const;
export type PrayerKey = (typeof PRAYERS)[number]["key"];

export type DayTimes = Record<PrayerKey, Date>;

function parameters(settings: PrayerSettings, coordinates: Coordinates): CalculationParameters {
  const params = CalculationMethod[settings.method]();
  params.madhab = settings.asr === "hanafi" ? Madhab.Hanafi : Madhab.Shafi;
  // Far north or south (e.g. UK summer) the sun barely sets; use the standard fallback.
  params.highLatitudeRule = HighLatitudeRule.recommended(coordinates);
  return params;
}

/** The calendar date at the place (not the device), as a local Date adhan can read. */
function dateAt(place: Place, instant: Date, addDays = 0): Date {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: place.tz }).format(instant).split("-").map(Number);
  return new Date(y, m - 1, d + addDays);
}

export function timesFor(settings: PrayerSettings, instant: Date, addDays = 0): DayTimes {
  const coordinates = new Coordinates(settings.place.lat, settings.place.lng);
  const t = new PrayerTimes(coordinates, dateAt(settings.place, instant, addDays), parameters(settings, coordinates));
  return { fajr: t.fajr, sunrise: t.sunrise, dhuhr: t.dhuhr, asr: t.asr, maghrib: t.maghrib, isha: t.isha };
}

export type PrayerDay = {
  today: DayTimes;
  tomorrow: DayTimes;
  /** The next of the five prayers (sunrise is not a prayer) */
  next: { key: PrayerKey; at: Date };
  /** The prayer whose time has started and not yet ended, if any */
  current: PrayerKey | null;
  /** Sehri ends at Fajr; Iftar is at Maghrib */
  fast: { kind: "sehri" | "iftar"; at: Date };
};

export function prayerDay(settings: PrayerSettings, now: Date): PrayerDay {
  const today = timesFor(settings, now);
  const tomorrow = timesFor(settings, now, 1);
  const order: PrayerKey[] = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
  const nextKey = order.find((k) => today[k] > now);
  const next = nextKey ? { key: nextKey, at: today[nextKey] } : { key: "fajr" as const, at: tomorrow.fajr };

  let current: PrayerKey | null = null;
  if (now >= today.isha || now < today.fajr) current = "isha";
  else if (now >= today.maghrib) current = "maghrib";
  else if (now >= today.asr) current = "asr";
  else if (now >= today.dhuhr) current = "dhuhr";
  else if (now < today.sunrise) current = "fajr";

  const fast =
    now < today.fajr
      ? { kind: "sehri" as const, at: today.fajr }
      : now < today.maghrib
        ? { kind: "iftar" as const, at: today.maghrib }
        : { kind: "sehri" as const, at: tomorrow.fajr };

  return { today, tomorrow, next, current, fast };
}

/** e.g. "5:43 AM", in the place's own time zone. */
export function formatTime(date: Date, place: Place): string {
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: place.tz }).format(date);
}

/** e.g. "2h 05m" or "14m 09s" for the last hour. */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m ${String(s).padStart(2, "0")}s`;
}

/** Direction of the Kaaba in degrees from true north (clockwise). */
export function qiblaBearing(place: Pick<Place, "lat" | "lng">): number {
  return Qibla(new Coordinates(place.lat, place.lng));
}
