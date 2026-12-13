import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageTransition } from "@/components/app/PageTransition";
import { QuickQuranAccess } from "@/components/quran/QuickQuranAccess";
import { PageHeader } from "@/components/ui/PageHeader";
import { getJuzStartPages, getMushafIndex } from "@/lib/quran/mushaf";
import { getMushafConfig, type MushafConfig } from "@/lib/quran/mushaf-config";
import { describeJuz, getChapters, getJuzs } from "@/lib/quran/structure";
import { cn } from "@/lib/cn";

export const metadata = { title: "Choose a surah or para", other: { google: "notranslate" } };

/**
 * Step 2 of reading: pick a surah, or a para (juz) with ?by=para.
 * Each link opens the page where it starts in this layout.
 */
export default function SurahListPage({ params, searchParams }: PageProps<"/quran/[layout]">) {
  return (
    <PageTransition>
      <Suspense fallback={<ListSkeleton />}>
        <SurahList params={params} searchParams={searchParams} />
      </Suspense>
    </PageTransition>
  );
}

/** Writes a number in Urdu digits, e.g. for "پارہ ۱۲". */
const urduDigits = (n: number) => String(n).replace(/[0-9]/g, (d) => String.fromCharCode(0x06f0 + Number(d)));

async function SurahList({
  params,
  searchParams,
}: {
  params: Promise<{ layout: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ layout }, query] = await Promise.all([params, searchParams]);
  const config = getMushafConfig(layout);
  if (!config) notFound();
  const byPara = query.by === "para";

  return (
    <>
      <PageHeader
        eyebrow={`${config.name} · ${config.pages} pages`}
        title={byPara ? "Choose a para" : "Choose a surah"}
        subtitle={`Tap a ${byPara ? "para" : "surah"} to open it, or start from the first page.`}
        backHref="/quran"
        backLabel="All mushaf layouts"
      />
      <ListTabs layoutKey={config.key} byPara={byPara} />
      {byPara ? <ParaList config={config} /> : <ChapterList config={config} />}
    </>
  );
}

/** Surah or Para: two links, so each list has its own address and works without JavaScript. */
function ListTabs({ layoutKey, byPara }: { layoutKey: string; byPara: boolean }) {
  const tabs = [
    { href: `/quran/${layoutKey}`, active: !byPara, en: "Surahs", ur: "سورتیں" },
    { href: `/quran/${layoutKey}?by=para`, active: byPara, en: "Paras (Juz)", ur: "پارے" },
  ];
  return (
    <nav aria-label="List by" className="neu-inset mb-6 inline-flex gap-1 rounded-full p-1">
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          replace
          scroll={false}
          aria-current={t.active ? "page" : undefined}
          className={cn(
            "inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold",
            t.active ? "neu-raised-sm text-accent" : "text-muted hover:text-text",
          )}
        >
          {t.en}
          <span lang="ur" dir="rtl" className="urdu-text text-xs leading-none">
            {t.ur}
          </span>
        </Link>
      ))}
    </nav>
  );
}

async function ParaList({ config }: { config: MushafConfig }) {
  const [juzs, chapters, starts] = await Promise.all([getJuzs(), getChapters(), getJuzStartPages(config.key)]);
  return (
    <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {juzs.map((j) => {
        const page = starts[j.number] ?? 1;
        return (
          <li key={j.number}>
            <Link
              href={`/quran/${config.key}/${page}`}
              className="neu-raised-sm neu-press flex items-center gap-4 px-4 py-3.5"
            >
              <span className="neu-inset grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-semibold text-accent">
                {j.number}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">Para {j.number}</span>
                <span className="line-clamp-2 text-xs text-muted">
                  {describeJuz(j, chapters)} · page {page}
                </span>
              </span>
              <span lang="ur" dir="rtl" className="urdu-text text-base leading-none text-text">
                {`پارہ ${urduDigits(j.number)}`}
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

async function ChapterList({ config }: { config: MushafConfig }) {
  const [chapters, index] = await Promise.all([getChapters(), getMushafIndex(config.key)]);
  const options = chapters.map((c) => ({ id: c.id, nameSimple: c.nameSimple, versesCount: c.versesCount }));
  return (
    <>
      <QuickQuranAccess chapters={options} forcedLayout={config.key} className="mb-6" />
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
