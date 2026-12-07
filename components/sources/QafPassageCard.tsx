import type { ReactNode } from "react";
import { ArrowSquareOutIcon, BookBookmarkIcon } from "@phosphor-icons/react/ssr";
import { cn } from "@/lib/cn";

/**
 * Shape of a Qaf passage as the UI needs it. Kept here (not imported from the
 * server-only client) so client components can render saved sources too.
 */
export type QafSource = {
  id: string;
  title: string;
  url: string;
  turathUrl: string;
  text: string;
  pages: { vol: string | null; page: number | null }[];
  book: { title: string; titleArabic: string };
  author: { name: string; nameArabic: string };
};

/** "vol. 4, p. 233–234" from the printed pages a passage spans. */
export function formatPages(pages: QafSource["pages"]): string {
  const known = pages.filter((p) => p.page !== null);
  if (known.length === 0) return "";
  const first = known[0];
  const last = known[known.length - 1];
  const vol = first.vol ? `vol. ${first.vol}, ` : "";
  return first.page === last.page || first.vol !== last.vol ? `${vol}p. ${first.page}` : `${vol}pp. ${first.page}–${last.page}`;
}

/**
 * One classical passage, exactly as Qaf returns it: the Arabic text unaltered,
 * then book, author and printed page, with links to the passage on Qaf and to
 * the printed page. We never translate or summarise it.
 */
export function QafPassageCard({
  source,
  action,
  className,
}: {
  source: QafSource;
  /** Optional control, e.g. "Attach" in the teacher's source picker. */
  action?: ReactNode;
  className?: string;
}) {
  const pages = formatPages(source.pages);
  return (
    <article className={cn("neu-inset p-4 sm:p-5", className)}>
      <p lang="ar" dir="rtl" translate="no" className="classical-text text-text">
        {source.text}
      </p>
      {/* We never machine-translate classical texts; Qaf gives the original Arabic only. */}
      <p className="mt-2 text-xs text-muted">
        <span data-tr-lang="ur" lang="ur" className="urdu-text">
          اس عبارت کا اردو ترجمہ دستیاب نہیں۔ مطلب کسی استاد سے پوچھیں۔
        </span>
        <span data-tr-lang="en">No translation is available for this classical passage. Ask a teacher what it means.</span>
      </p>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-line pt-3">
        <div className="min-w-0 text-sm">
          <p className="flex flex-wrap items-center gap-x-2 font-semibold">
            <BookBookmarkIcon size={16} weight="light" className="shrink-0 text-accent" aria-hidden />
            <span className="min-w-0 break-words">{source.book.title}</span>
            <span lang="ar" dir="rtl" className="classical-text text-[0.95em] font-normal text-muted">
              {source.book.titleArabic}
            </span>
          </p>
          <p className="mt-0.5 text-muted">
            {source.author.name}
            {pages ? ` · ${pages}` : ""}
          </p>
        </div>
        {action}
      </div>
      <p className="mt-2 flex flex-wrap gap-x-4 text-sm">
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-accent underline-offset-4 hover:underline"
        >
          Read on Qaf <ArrowSquareOutIcon size={14} aria-hidden />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
        <a
          href={source.turathUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 text-muted underline-offset-4 hover:text-text hover:underline"
        >
          Printed page <ArrowSquareOutIcon size={14} aria-hidden />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </p>
    </article>
  );
}
