"use client";

import { useState } from "react";
import { BookOpenTextIcon, FlagIcon, PlayIcon } from "@phosphor-icons/react";
import { requestReciteFrom } from "@/components/tonight/audio";
import { cn } from "@/lib/cn";
import type { PageTranslation } from "@/lib/quran/mushaf";
import { AyahReportPanel, AyahTafsirPanel, CopyShareAyahButtons } from "./AyahTools";
import { AyahBookmarkButton } from "./Bookmarks";

/** One ayah row in the page translation column, with Listen, Tafsir, Bookmark, Copy/Share, and Report actions. */
export function PageAyahCard({
  ayah,
  mushaf,
  page,
  surahName,
}: {
  ayah: PageTranslation;
  mushaf: string;
  page: number;
  surahName: string;
}) {
  const [openPanel, setOpenPanel] = useState<"tafsir" | "report" | null>(null);
  const ayahNum = ayah.key.split(":")[1];
  const anchorId = `ayah-${ayah.key.replace(":", "-")}`;
  const sharePath = `/quran/${mushaf}/${page}#${anchorId}`;

  return (
    <li id={anchorId} className="neu-inset scroll-mt-24 px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-accent">
          {surahName} · {ayahNum}
        </p>
        <AyahBookmarkButton layout={mushaf} page={page} ayahKey={ayah.key} surahName={surahName} compact />
      </div>

      {ayah.ur && (
        <p data-tr-lang="ur" lang="ur" dir="rtl" className="urdu-text mt-1 text-lg">
          {ayah.ur}
        </p>
      )}
      <p data-tr-lang={ayah.ur ? "en" : undefined} className="mt-1 leading-7 text-pretty">
        {ayah.en}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => requestReciteFrom(ayah.key)}
          aria-label={`Listen to ayah ${ayah.key}`}
          className="neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-muted hover:text-text"
        >
          <PlayIcon size={14} weight="fill" aria-hidden />
          <span>Listen</span>
        </button>

        <button
          type="button"
          onClick={() => setOpenPanel((p) => (p === "tafsir" ? null : "tafsir"))}
          aria-expanded={openPanel === "tafsir"}
          aria-label={`Tafsir for ayah ${ayah.key}`}
          className={cn(
            "neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold",
            openPanel === "tafsir" ? "text-accent" : "text-muted hover:text-text",
          )}
        >
          <BookOpenTextIcon size={15} weight={openPanel === "tafsir" ? "fill" : "regular"} aria-hidden />
          <span>Tafsir</span>
        </button>

        <CopyShareAyahButtons
          ayahKey={ayah.key}
          surahName={surahName}
          arabic={ayah.arabic}
          en={ayah.en}
          ur={ayah.ur}
          sharePath={sharePath}
        />

        <button
          type="button"
          onClick={() => setOpenPanel((p) => (p === "report" ? null : "report"))}
          aria-expanded={openPanel === "report"}
          aria-label={`Report an issue with ayah ${ayah.key}`}
          className={cn(
            "neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold",
            openPanel === "report" ? "text-accent" : "text-muted hover:text-text",
          )}
        >
          <FlagIcon size={14} weight={openPanel === "report" ? "fill" : "regular"} aria-hidden />
          <span>Report</span>
        </button>
      </div>

      {openPanel === "tafsir" && <AyahTafsirPanel ayahKey={ayah.key} />}
      {openPanel === "report" && <AyahReportPanel ayahKey={ayah.key} onClose={() => setOpenPanel(null)} />}
    </li>
  );
}
