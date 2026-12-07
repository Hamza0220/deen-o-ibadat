/**
 * Hijri (Islamic) calendar by calculation: the Umm al-Qura calendar built into
 * every modern browser and Node.js (Intl). The real start of a month follows
 * the moon sighting where the reader lives (in Pakistan, the Ruet-e-Hilal
 * Committee announces it), which can differ by a day, so the reader can shift
 * every date by one day (HIJRI_OFFSET_KEY, saved on this device).
 *
 * Gregorian days are handled as UTC midnights so time zones and daylight
 * saving never move a date. Safe for client and server.
 */

export type HijriDate = { year: number; month: number; day: number };
export type HijriMonth = { year: number; month: number };

export const HIJRI_MONTHS: readonly (readonly [en: string, ur: string])[] = [
  ["Muharram", "محرم"],
  ["Safar", "صفر"],
  ["Rabi al-Awwal", "ربیع الاول"],
  ["Rabi al-Thani", "ربیع الثانی"],
  ["Jumada al-Ula", "جمادی الاولیٰ"],
  ["Jumada al-Thaniyah", "جمادی الثانیہ"],
  ["Rajab", "رجب"],
  ["Sha'ban", "شعبان"],
  ["Ramadan", "رمضان"],
  ["Shawwal", "شوال"],
  ["Dhul Qa'dah", "ذوالقعدہ"],
  ["Dhul Hijjah", "ذوالحجہ"],
];

/** Days of the year the calendar marks. Names only: no rulings are attached to them here. */
export type HijriEvent = { month: number; day: number; en: string; ur: string; eid?: boolean };

export const HIJRI_EVENTS: readonly HijriEvent[] = [
  { month: 1, day: 1, en: "Islamic New Year", ur: "اسلامی نیا سال" },
  { month: 1, day: 10, en: "Day of Ashura", ur: "یومِ عاشورہ" },
  { month: 9, day: 1, en: "Ramadan begins", ur: "رمضان کا آغاز" },
  { month: 10, day: 1, en: "Eid ul Fitr", ur: "عید الفطر", eid: true },
  { month: 12, day: 9, en: "Day of Arafah", ur: "یومِ عرفہ" },
  { month: 12, day: 10, en: "Eid ul Adha", ur: "عید الاضحیٰ", eid: true },
];

export const HIJRI_OFFSET_KEY = "dio:v1:hijri-offset";
export const HIJRI_OFFSET_EVENT = "dio-hijri-offset-change";
export type HijriOffset = -1 | 0 | 1;

export const DAY_MS = 86_400_000;

const formatter = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
  timeZone: "UTC",
  day: "numeric",
  month: "numeric",
  year: "numeric",
});

/** The reader's local calendar day, as a UTC midnight. */
export function todayUtc(now: Date = new Date()): Date {
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function addDays(day: Date, days: number): Date {
  return new Date(day.getTime() + days * DAY_MS);
}

export function daysBetween(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / DAY_MS);
}

/**
 * Hijri date of a Gregorian day. offset -1 means the local month started a
 * day later than calculated (so the local date is one day behind).
 */
export function hijriOf(day: Date, offset: HijriOffset = 0): HijriDate {
  const parts = formatter.formatToParts(addDays(day, offset));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return { year: get("year"), month: get("month"), day: get("day") };
}

/** Moves a Hijri month forward or back, across years. */
export function shiftMonth({ year, month }: HijriMonth, delta: number): HijriMonth {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

/** Approximate days from b to a, from the mean lunar month (29.53 days). */
function roughDays(a: HijriDate, b: HijriDate): number {
  return ((a.year - b.year) * 12 + (a.month - b.month)) * 29.530588 + (a.day - b.day);
}

/** Gregorian day on which a Hijri month begins (its 1st). */
export function monthStart({ year, month }: HijriMonth, offset: HijriOffset = 0): Date {
  const target: HijriDate = { year, month, day: 1 };
  // 1 Muharram 1 AH fell on 19 July 622 (proleptic Gregorian): estimate, then walk to the exact day.
  const epoch = Date.UTC(622, 6, 19);
  let day = new Date(epoch + Math.round(roughDays(target, { year: 1, month: 1, day: 1 })) * DAY_MS);
  for (let i = 0; i < 40; i++) {
    const h = hijriOf(day, offset);
    if (h.year === year && h.month === month && h.day === 1) return day;
    const rough = roughDays(target, h);
    const step = Math.round(rough);
    day = addDays(day, step === 0 ? Math.sign(rough) || 1 : step);
  }
  return day;
}

/** Every Gregorian day of a Hijri month, in order (29 or 30 days). */
export function monthDays(month: HijriMonth, offset: HijriOffset = 0): Date[] {
  const start = monthStart(month, offset);
  const length = daysBetween(start, monthStart(shiftMonth(month, 1), offset));
  return Array.from({ length }, (_, i) => addDays(start, i));
}

export function eventsOn(date: HijriDate): HijriEvent[] {
  return HIJRI_EVENTS.filter((e) => e.month === date.month && e.day === date.day);
}

/** The next time an event falls on or after `today`, with the days left. */
export function nextOccurrence(
  event: HijriEvent,
  today: Date,
  offset: HijriOffset = 0,
): { date: Date; hijriYear: number; daysLeft: number } {
  const year = hijriOf(today, offset).year;
  const on = (y: number) => addDays(monthStart({ year: y, month: event.month }, offset), event.day - 1);
  const thisYear = on(year);
  const date = daysBetween(today, thisYear) >= 0 ? thisYear : on(year + 1);
  return { date, hijriYear: date === thisYear ? year : year + 1, daysLeft: daysBetween(today, date) };
}

export function readHijriOffset(): HijriOffset {
  try {
    const value = Number(window.localStorage.getItem(HIJRI_OFFSET_KEY));
    return value === -1 || value === 1 ? value : 0;
  } catch {
    return 0;
  }
}

export function saveHijriOffset(value: HijriOffset): void {
  try {
    if (value === 0) window.localStorage.removeItem(HIJRI_OFFSET_KEY);
    else window.localStorage.setItem(HIJRI_OFFSET_KEY, String(value));
  } catch {
    // Storage blocked: the choice still applies until the page is closed.
  }
  window.dispatchEvent(new Event(HIJRI_OFFSET_EVENT));
}

export function subscribeHijriOffset(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === HIJRI_OFFSET_KEY) onChange();
  };
  window.addEventListener(HIJRI_OFFSET_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(HIJRI_OFFSET_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}
