"use client";

import { useState } from "react";
import { BookOpenTextIcon, FlagIcon } from "@phosphor-icons/react";
import { AyahReportPanel, AyahTafsirPanel, CopyShareAyahButtons } from "@/components/quran/AyahTools";
import { cn } from "@/lib/cn";

/** Interactive Tafsir, Copy/Share, and Report actions for an ayah card on the Tonight page. */
export function TonightAyahActions({
  ayahKey,
  surahName,
  arabic,
  en,
  ur,
}: {
  ayahKey: string;
  surahName: string;
  arabic: string;
  en: string;
  ur: string;
}) {
  const [openPanel, setOpenPanel] = useState<"tafsir" | "report" | null>(null);

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setOpenPanel((p) => (p === "tafsir" ? null : "tafsir"))}
          aria-expanded={openPanel === "tafsir"}
          aria-label={`Tafsir for ayah ${ayahKey}`}
          className={cn(
            "neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold",
            openPanel === "tafsir" ? "text-accent" : "text-muted hover:text-text",
          )}
        >
          <BookOpenTextIcon size={15} weight={openPanel === "tafsir" ? "fill" : "regular"} aria-hidden />
          <span>Tafsir</span>
        </button>

        <CopyShareAyahButtons
          ayahKey={ayahKey}
          surahName={surahName}
          arabic={arabic}
          en={en}
          ur={ur}
          sharePath="/tonight"
        />

        <button
          type="button"
          onClick={() => setOpenPanel((p) => (p === "report" ? null : "report"))}
          aria-expanded={openPanel === "report"}
          aria-label={`Report an issue with ayah ${ayahKey}`}
          className={cn(
            "neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold",
            openPanel === "report" ? "text-accent" : "text-muted hover:text-text",
          )}
        >
          <FlagIcon size={14} weight={openPanel === "report" ? "fill" : "regular"} aria-hidden />
          <span>Report</span>
        </button>
      </div>

      {openPanel === "tafsir" && <AyahTafsirPanel ayahKey={ayahKey} />}
      {openPanel === "report" && <AyahReportPanel ayahKey={ayahKey} onClose={() => setOpenPanel(null)} />}
    </div>
  );
}
