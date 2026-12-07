import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageTransition } from "@/components/app/PageTransition";
import { PageHeader } from "@/components/ui/PageHeader";
import { getMushafIndex } from "@/lib/quran/mushaf";
import { getMushafConfig } from "@/lib/quran/mushaf-config";
import { getChapters } from "@/lib/quran/structure";

export const metadata = { title: "Choose a surah", other: { google: "notranslate" } };

/** Step 2 of reading: pick a surah. Each link opens the page where it starts in this layout. */
export default function SurahListPage({ params }: PageProps<"/quran/[layout]">) {
  return (
    <PageTransition>
      <Suspense fallback={<ListSkeleton />}>
        <SurahList params={params} />
      </Suspense>
    </PageTransition>
  );
}

async function SurahList({ params }: { params: Promise<{ layout: string }> }) {
  const { layout } = await params;
  const config = getMushafConfig(layout);
  if (!config) notFound();
  const [chapters, index] = await Promise.all([getChapters(), getMushafIndex(config.key)]);

  return (
    <>
      <PageHeader
        eyebrow={`${config.name} · ${config.pages} pages`}
        title="Choose a surah"
        subtitle="Tap a surah to open it, or start from the first page."
        backHref="/quran"
        backLabel="All mushaf layouts"
      />
      <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {chapters.map((c) => {
          const page = index.chapterStart[c.id] ?? 1;
          return (
            <li key={c.id}>
              <Link
                href={`/quran/${config.key}/${page}`}
                className="neu-raised-sm neu-press flex items-center gap-4 px-4 py-3.5"
              >
                <span className="neu-inset grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-semibold text-accent">
                  {c.id}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{c.nameSimple}</span>
                  <span className="block truncate text-xs text-muted">
                    {c.translatedNameUr ? (
                      <>
                        <span data-tr-lang="ur" lang="ur" dir="rtl">
                          {c.translatedNameUr}
                        </span>
                        <span data-tr-lang="en">{c.translatedName}</span>
                      </>
                    ) : (
                      c.translatedName
                    )}{" "}
                    · {c.versesCount} ayat · page {page}
                  </span>
                </span>
                <span lang="ar" dir="rtl" translate="no" className="quran-text text-base leading-none text-text">
                  {c.nameArabic}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </>
  );
}

function ListSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" aria-label="Loading surahs">
      {Array.from({ length: 12 }, (_, i) => (
        <div key={i} className="neu-inset h-[4.25rem] motion-safe:animate-pulse" />
      ))}
    </div>
  );
}
