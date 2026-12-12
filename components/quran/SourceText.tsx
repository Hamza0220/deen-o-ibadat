import type { TextBlock } from "@/lib/quran/tonight";
import { cn } from "@/lib/cn";

/** Source text blocks (tafsir, surah notes). dir="auto" keeps Arabic quotes right-to-left. */
export function SourceText({ blocks, lang }: { blocks: TextBlock[]; lang: "en" | "ur" }) {
  return (
    <div lang={lang} dir={lang === "ur" ? "rtl" : undefined} className={cn("space-y-3", lang === "ur" && "urdu-text")}>
      {blocks.map((b, i) =>
        b.kind === "heading" ? (
          <h4 key={i} dir="auto" className="pt-1 font-semibold">
            {b.text}
          </h4>
        ) : (
          <p key={i} dir="auto" className="leading-7 text-pretty">
            {b.text}
          </p>
        ),
      )}
    </div>
  );
}
