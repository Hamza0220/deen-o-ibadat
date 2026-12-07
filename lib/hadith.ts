import "server-only";
import { cacheLife } from "next/cache";

/**
 * Hadith of the day from Sahih al-Bukhari (every hadith in it is sahih).
 *
 * Source: the open Hadith API by Fawaz Ahmed (github.com/fawazahmed0/hadith-api,
 * served from jsDelivr): Arabic, Urdu and English (Muhsin Khan), matched by
 * hadith number. Text is shown exactly as the source gives it; nothing here
 * is written, translated or summarised by AI.
 *
 * The topic follows the Islamic month (fasting in Ramadan, Laylat al-Qadr in
 * the last ten nights, Hajj in Dhul Hijjah...). Which hadith of the topic is
 * shown follows the date, so everyone sees the same hadith on the same day.
 */

const CDN = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions";
const TIME_ZONE = "Asia/Karachi";
/** Very long narrations are skipped for the daily card; they stay on sunnah.com. */
const MAX_ARABIC_CHARS = 1400;

export type Hadith = {
  number: number;
  arabic: string;
  urdu: string;
  english: string;
  /** Book (chapter) of Sahih al-Bukhari, e.g. "Fasting" */
  book: string;
  /** Read it on sunnah.com, which uses the same numbering */
  url: string;
};

export type DailyHadith = Hadith & {
  /** Date in Pakistan, YYYY-MM-DD */
  date: string;
  hijri: { day: number; month: number; year: number; monthEn: string; monthUr: string };
  theme: { en: string; ur: string };
};

const HIJRI_MONTHS: [en: string, ur: string][] = [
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

type Theme = { en: string; ur: string; sections: number[] };

/** Books of Sahih al-Bukhari for each time of the year (section numbers of the Hadith API). */
function themeFor(month: number, day: number): Theme {
  if (month === 9 && day >= 21) {
    return { en: "The last ten nights: Laylat al-Qadr and I'tikaf", ur: "آخری عشرہ: لیلۃ القدر اور اعتکاف", sections: [32, 33] };
  }
  if (month === 9) return { en: "Ramadan: fasting and Taraweeh", ur: "رمضان: روزہ اور تراویح", sections: [30, 31] };
  if (month === 8) return { en: "Sha'ban: getting ready for Ramadan", ur: "شعبان: رمضان کی تیاری", sections: [30] };
  if (month === 11) return { en: "Hajj and Umrah", ur: "حج اور عمرہ", sections: [25, 26] };
  if (month === 12 && day <= 13) return { en: "Hajj and Eid al-Adha", ur: "حج اور عید الاضحیٰ", sections: [25, 73] };
  return { en: "Good character and a tender heart", ur: "اچھے اخلاق اور نرم دل", sections: [78, 81, 80] };
}

type Section = { metadata: { section: Record<string, string> }; hadiths: { hadithnumber: number; text: string }[] };

/** One book of one edition. The API asks clients to fall back from .min.json to .json. */
async function fetchSection(edition: string, section: number): Promise<Section> {
  "use cache";
  cacheLife("days");
  for (const ext of ["min.json", "json"]) {
    const res = await fetch(`${CDN}/${edition}/sections/${section}.${ext}`);
    if (res.ok) return (await res.json()) as Section;
  }
  throw new Error(`Hadith API: ${edition} section ${section} unavailable`);
}

/** All hadith of a book of Sahih al-Bukhari that have Arabic, Urdu and English text, in order. */
export async function bookHadith(section: number): Promise<Hadith[]> {
  const [ara, urd, eng] = await Promise.all(
    ["ara-bukhari", "urd-bukhari", "eng-bukhari"].map((edition) => fetchSection(edition, section)),
  );
  const urdu = new Map(urd.hadiths.map((h) => [h.hadithnumber, h.text]));
  const english = new Map(eng.hadiths.map((h) => [h.hadithnumber, h.text]));
  const book = eng.metadata.section[String(section)] ?? "";
  return ara.hadiths.flatMap((h) => {
    const u = urdu.get(h.hadithnumber)?.trim();
    const e = english.get(h.hadithnumber)?.trim();
    const a = h.text.trim();
    if (!a || !u || !e || a.length > MAX_ARABIC_CHARS) return [];
    return [{ number: h.hadithnumber, arabic: a, urdu: u, english: e, book, url: `https://sunnah.com/bukhari:${h.hadithnumber}` }];
  });
}

function pakistanDate(now: Date) {
  const iso = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now); // YYYY-MM-DD
  const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "numeric",
    year: "numeric",
  }).formatToParts(now);
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return { iso, hijri: { day: part("day"), month: part("month"), year: part("year") } };
}

/** Today's hadith (Pakistan date). The same for every visitor on the same day. */
export async function getDailyHadith(): Promise<DailyHadith> {
  "use cache";
  cacheLife({ revalidate: 60 * 30, expire: 60 * 60 * 6 });
  const { iso, hijri } = pakistanDate(new Date());
  const theme = themeFor(hijri.month, hijri.day);
  const list = (await Promise.all(theme.sections.map(bookHadith))).flat();
  if (list.length === 0) throw new Error("Hadith API returned no usable hadith");

  // Ramadan: one step a day through the topic; otherwise a step per calendar day.
  const dayNumber = Math.floor(Date.parse(`${iso}T00:00:00Z`) / 86_400_000);
  const index = (hijri.month === 9 ? hijri.day - 1 : dayNumber) % list.length;
  const [monthEn, monthUr] = HIJRI_MONTHS[hijri.month - 1] ?? ["", ""];
  return {
    ...list[index],
    date: iso,
    hijri: { ...hijri, monthEn, monthUr },
    theme: { en: theme.en, ur: theme.ur },
  };
}

export type GradedHadith = Omit<Hadith, "book"> & {
  /** e.g. "Jami' at-Tirmidhi" */
  collection: string;
  /** Grading by named scholars, exactly as the source gives it (empty for Sahih al-Bukhari) */
  grades: { name: string; grade: string }[];
};

const COLLECTIONS = {
  bukhari: { name: "Sahih al-Bukhari", sunnah: "bukhari" },
  tirmidhi: { name: "Jami' at-Tirmidhi", sunnah: "tirmidhi" },
} as const;

type SingleHadith = { hadiths: { hadithnumber: number; text: string; grades?: { name: string; grade: string }[] }[] };

async function fetchOne(edition: string, n: number): Promise<SingleHadith> {
  "use cache";
  cacheLife("days");
  for (const ext of ["min.json", "json"]) {
    const res = await fetch(`${CDN}/${edition}/${n}.${ext}`);
    if (res.ok) return (await res.json()) as SingleHadith;
  }
  throw new Error(`Hadith API: ${edition} ${n} unavailable`);
}

/** One hadith by number, in Arabic, Urdu and English, with its grading. Shown unaltered. */
export async function getHadith(collection: keyof typeof COLLECTIONS, n: number): Promise<GradedHadith> {
  const [ara, urd, eng] = await Promise.all(["ara", "urd", "eng"].map((l) => fetchOne(`${l}-${collection}`, n)));
  const a = ara.hadiths[0];
  const info = COLLECTIONS[collection];
  return {
    number: n,
    arabic: a.text.trim(),
    urdu: urd.hadiths[0]?.text.trim() ?? "",
    english: eng.hadiths[0]?.text.trim() ?? "",
    url: `https://sunnah.com/${info.sunnah}:${n}`,
    collection: info.name,
    grades: a.grades ?? [],
  };
}
