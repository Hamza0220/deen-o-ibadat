/**
 * Tajweed colour groups for the recite stages. The marks themselves come from Quran Foundation
 * (`text_uthmani_tajweed`); here we only give each group its usual colour and its name. As agreed, we name the
 * rules but do not explain them: a teacher does that. Colours are darker than the usual print colours so they
 * stay readable on the cream cards (at least 3:1 for the large Quran text). Safe for client and server.
 */

export type TajweedGroup = "silent" | "madd" | "ghunnah" | "qalqalah" | "ikhfa" | "idgham" | "iqlab";

export const TAJWEED_GROUPS: Record<TajweedGroup, { en: string; ur: string; color: string }> = {
  madd: { en: "Madd", ur: "مد", color: "#2453d6" },
  ghunnah: { en: "Ghunnah", ur: "غنہ", color: "#c2570a" },
  qalqalah: { en: "Qalqalah", ur: "قلقلہ", color: "#c8102e" },
  ikhfa: { en: "Ikhfa", ur: "اخفاء", color: "#8a1aa0" },
  idgham: { en: "Idgham", ur: "ادغام", color: "#137a36" },
  iqlab: { en: "Iqlab", ur: "اقلاب", color: "#0a72a6" },
  silent: { en: "Not read aloud", ur: "خاموش حرف", color: "#767676" },
};

/** Quran Foundation's tajweed class names, grouped */
const CLASS_TO_GROUP: Record<string, TajweedGroup> = {
  ham_wasl: "silent",
  laam_shamsiyah: "silent",
  slnt: "silent",
  madda_normal: "madd",
  madda_permissible: "madd",
  madda_necessary: "madd",
  madda_obligatory: "madd",
  ghunnah: "ghunnah",
  qalaqah: "qalqalah",
  qalqalah: "qalqalah",
  ikhafa: "ikhfa",
  ikhafa_shafawi: "ikhfa",
  idgham_ghunnah: "idgham",
  idgham_wo_ghunnah: "idgham",
  idgham_shafawi: "idgham",
  idgham_mutajanisayn: "idgham",
  idgham_mutaqaribayn: "idgham",
  iqlab: "iqlab",
};

export function groupOf(className: string): TajweedGroup | null {
  return CLASS_TO_GROUP[className] ?? null;
}

/** A run of Quran text in one tajweed colour (or none) */
export type TajweedPiece = { text: string; group: TajweedGroup | null };
