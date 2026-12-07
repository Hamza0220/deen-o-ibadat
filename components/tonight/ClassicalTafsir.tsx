import { cacheLife } from "next/cache";
import { BooksIcon } from "@phosphor-icons/react/ssr";
import { QafPassageCard } from "@/components/sources/QafPassageCard";
import { plainArabicQuery, qafConfigured, searchQaf, type QafPassage } from "@/lib/qaf";

/** Classical scholars only: authors who died before 1000 AH. */
const CLASSICAL_BEFORE_AH = 1000;
const PASSAGES = 3;

/**
 * Passages from classical tafsir books that discuss this ayah, found by
 * searching the Qaf library for the ayah's own words. Results are also kept in
 * Redis for 7 days (lib/qaf.ts), so each night costs one search a week at most.
 * Errors are thrown (never cached) and handled by the component.
 */
async function classicalPassages(arabic: string): Promise<QafPassage[]> {
  "use cache";
  cacheLife({ revalidate: 60 * 60 * 24, expire: 60 * 60 * 24 * 7 });
  return searchQaf(plainArabicQuery(arabic), {
    limit: PASSAGES,
    genres: ["quran-commentary"],
    diedBeforeAH: CLASSICAL_BEFORE_AH,
  });
}

export async function ClassicalTafsir({ verseKey, arabic }: { verseKey: string; arabic: string }) {
  if (!qafConfigured()) return null;

  let passages: QafPassage[];
  try {
    passages = await classicalPassages(arabic);
  } catch {
    return (
      <p className="neu-inset mt-5 p-4 text-sm text-muted">
        Classical tafsir passages could not be loaded right now. Please try again later.
      </p>
    );
  }
  if (passages.length === 0) return null;

  return (
    <details className="neu-raised mt-5 p-5 sm:p-6">
      <summary className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
        <BooksIcon size={20} weight="light" className="text-accent" aria-hidden />
        From the classical tafsir books on {verseKey}
      </summary>
      <div className="mt-4 border-t border-line pt-4">
        <p className="mb-4 text-sm leading-6 text-muted">
          Passages in their original Arabic, as printed, from tafsir works by scholars who died before{" "}
          {CLASSICAL_BEFORE_AH} AH. Found by searching the Qaf library for this ayah&apos;s words. Not translated or
          summarised: open a passage on Qaf to read it in full context.
        </p>
        <div className="grid gap-4">
          {passages.map((p) => (
            <QafPassageCard key={p.id} source={p} />
          ))}
        </div>
        <p className="mt-4 text-xs text-muted">
          Source: Qaf library of classical Islamic books (qaf.ai), with printed pages via Turath.
        </p>
      </div>
    </details>
  );
}

export function ClassicalTafsirSkeleton() {
  return <div aria-hidden className="neu-raised mt-5 h-16 motion-safe:animate-pulse" />;
}
