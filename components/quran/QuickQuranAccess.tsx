"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { ArrowRightIcon, CompassIcon, SparkleIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { adultKey, subscribeProfiles } from "@/lib/profiles";
import { DEFAULT_MUSHAF, getMushafConfig } from "@/lib/quran/mushaf-config";
import { LAST_READ_EVENT, LAST_READ_KEY } from "./ReaderControls";

export type ChapterOption = {
  id: number;
  nameSimple: string;
  versesCount: number;
};

const QUICK_LINKS: { key: string; en: string; ur: string; friday?: boolean }[] = [
  { key: "18:1", en: "Al-Kahf", ur: "الکہف", friday: true },
  { key: "2:255", en: "Ayatul Kursi", ur: "آیت الکرسی" },
  { key: "36:1", en: "Yasin", ur: "یٰسٓ" },
  { key: "67:1", en: "Al-Mulk", ur: "الملک" },
  { key: "55:1", en: "Ar-Rahman", ur: "الرحمٰن" },
  { key: "56:1", en: "Al-Waqi'ah", ur: "الواقعہ" },
  { key: "2:285", en: "Al-Baqarah 285–286", ur: "آخری دو آیات" },
  { key: "112:1", en: "Al-Ikhlas & Quls", ur: "سورۃ الاخلاص" },
];

const noop = () => () => {};

function readPreferredLayout(): string {
  try {
    const raw = window.localStorage.getItem(adultKey(LAST_READ_KEY));
    const parsed = raw ? (JSON.parse(raw) as { layout?: string }) : null;
    return parsed?.layout && getMushafConfig(parsed.layout) ? parsed.layout : DEFAULT_MUSHAF;
  } catch {
    return DEFAULT_MUSHAF;
  }
}

function subscribeLayout(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (!e.key || e.key.startsWith(LAST_READ_KEY)) onChange();
  };
  const offProfiles = subscribeProfiles(onChange);
  window.addEventListener(LAST_READ_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    offProfiles();
    window.removeEventListener(LAST_READ_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * 1-tap Sunnah surahs & Ayatul Kursi (highlighting Surah Al-Kahf on Fridays)
 * plus a direct "Go to Surah & Ayah" jumper opening the reader's Mushaf layout.
 */
export function QuickQuranAccess({
  chapters,
  forcedLayout,
  className,
}: {
  chapters: ChapterOption[];
  forcedLayout?: string;
  className?: string;
}) {
  const router = useRouter();
  const savedLayout = useSyncExternalStore(subscribeLayout, readPreferredLayout, () => DEFAULT_MUSHAF);
  const isFriday = useSyncExternalStore(noop, () => new Date().getDay() === 5, () => false);
  const activeLayout = forcedLayout ?? savedLayout;

  const [surah, setSurah] = useState(2);
  const [ayahInput, setAyahInput] = useState("255");
  const currentChapter = chapters.find((c) => c.id === surah) ?? chapters[0];
  const maxAyah = currentChapter?.versesCount ?? 286;

  function onJump(event: React.FormEvent) {
    event.preventDefault();
    const num = Math.min(maxAyah, Math.max(1, Number(ayahInput) || 1));
    router.push(`/api/quran/goto?key=${surah}:${num}&layout=${activeLayout}`);
  }

  return (
    <section aria-labelledby="quick-quran-title" className={cn("neu-raised p-5 sm:p-6", className)}>
      <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr] xl:items-center">
        <div>
          <p id="quick-quran-title" className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            <SparkleIcon size={14} weight="fill" aria-hidden />
            Quick open {isFriday ? "· Jumu'ah Mubarak" : ""}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {QUICK_LINKS.map((item) => {
              const highlight = Boolean(item.friday && isFriday);
              return (
                <Link
                  key={item.key}
                  href={`/api/quran/goto?key=${item.key}&layout=${activeLayout}`}
                  prefetch={false}
                  className={cn(
                    "inline-flex min-h-11 items-center gap-2 rounded-full px-3.5 text-xs font-semibold",
                    highlight ? "metal-gold" : "neu-raised-sm neu-press",
                  )}
                >
                  <span>{item.en}</span>
                  <span lang="ur" dir="rtl" className="urdu-text text-xs opacity-85">
                    {item.ur}
                  </span>
                  {highlight && <span className="rounded-full bg-black/15 px-1.5 py-0.5 text-[10px]">Jumu&apos;ah</span>}
                </Link>
              );
            })}
          </div>
        </div>

        {chapters.length > 0 && (
          <form onSubmit={onJump} className="neu-inset rounded-2xl p-3.5" aria-label="Go to surah and ayah">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-muted">
              <CompassIcon size={15} className="text-accent" aria-hidden />
              Go straight to Surah &amp; Ayah
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="jump-surah" className="sr-only">
                Surah
              </label>
              <select
                id="jump-surah"
                value={surah}
                onChange={(e) => {
                  const nextId = Number(e.target.value);
                  setSurah(nextId);
                  const nextMax = chapters.find((c) => c.id === nextId)?.versesCount ?? 1;
                  if ((Number(ayahInput) || 1) > nextMax) setAyahInput("1");
                }}
                className="neu-raised-sm min-h-11 min-w-0 flex-1 rounded-xl bg-transparent px-3 text-xs font-semibold text-text"
              >
                {chapters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id}. {c.nameSimple} ({c.versesCount})
                  </option>
                ))}
              </select>

              <label htmlFor="jump-ayah" className="sr-only">
                Ayah number
              </label>
              <input
                id="jump-ayah"
                type="number"
                inputMode="numeric"
                min={1}
                max={maxAyah}
                value={ayahInput}
                onChange={(e) => setAyahInput(e.target.value.replace(/\D/g, "").slice(0, 3))}
                placeholder="Ayah"
                className="neu-raised-sm h-11 w-20 rounded-xl bg-transparent px-2.5 text-center text-xs font-semibold tabular-nums text-text"
              />

              <button
                type="submit"
                className="metal-gold inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1 rounded-full px-4 text-xs font-semibold"
              >
                Open <ArrowRightIcon size={13} weight="bold" aria-hidden />
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
