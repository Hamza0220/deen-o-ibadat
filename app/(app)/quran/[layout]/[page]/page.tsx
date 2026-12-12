import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, ViewTransition } from "react";
import { ListIcon } from "@phosphor-icons/react/ssr";
import { MushafFitToggle } from "@/components/quran/MushafFitToggle";
import { MushafLinesToggle } from "@/components/quran/MushafLinesToggle";
import { TajweedLegend } from "@/components/quran/TajweedLegend";
import { MushafPage } from "@/components/quran/MushafPage";
import { PageRecitation } from "@/components/quran/PageRecitation";
import { PageTranslation } from "@/components/quran/PageTranslation";
import { BookmarkButton } from "@/components/quran/Bookmarks";
import { ReaderControls } from "@/components/quran/ReaderControls";
import { getBismillah, getMushafPage, getMushafPageTranslations } from "@/lib/quran/mushaf";
import { getMushafConfig, type MushafKey } from "@/lib/quran/mushaf-config";
import { getRecitationRange, getReciters } from "@/lib/quran/recitation";
import { getChapters, getJuzs, getRukus, rukusBetween, type Ruku } from "@/lib/quran/structure";
import { RECITER } from "@/lib/quran/tonight";

export const metadata = { title: "Reading", other: { google: "notranslate" } };

/** Step 3: the mushaf page itself. */
export default function ReaderPage({ params }: PageProps<"/quran/[layout]/[page]">) {
  return (
    <Suspense fallback={<ReaderSkeleton />}>
      <Reader params={params} />
    </Suspense>
  );
}

async function Reader({ params }: { params: Promise<{ layout: string; page: string }> }) {
  const { layout, page: pageParam } = await params;
  const config = getMushafConfig(layout);
  const page = Number(pageParam);
  if (!config || !Number.isInteger(page) || page < 1 || page > config.pages) notFound();

  const [data, chapters, juzs, bismillah, rukus] = await Promise.all([
    getMushafPage(config.key, page),
    getChapters(),
    getJuzs(),
    getBismillah(),
    getRukus().catch(() => [] as Ruku[]),
  ]);

  const surahNames = Object.fromEntries(chapters.map((c) => [c.id, c.nameSimple]));
  const chapterNames = Object.fromEntries(chapters.map((c) => [c.id, { arabic: c.nameArabic, simple: c.nameSimple }]));
  const surahsHere = data.chapterIds.map((id) => chapters.find((c) => c.id === id)?.nameSimple).filter(Boolean).join(" · ");
  const [firstSurah, firstAyah] = data.firstKey.split(":").map(Number);
  const juz = juzs.find((j) => {
    const range = j.verseMapping[String(firstSurah)];
    if (!range) return false;
    const [from, to] = range.split("-").map(Number);
    return firstAyah >= from && firstAyah <= to;
  });
  const rukuLabel = describeRukus(rukusBetween(rukus, data.firstKey, data.lastKey), surahNames, data.chapterIds.length > 1);

  return (
    <ViewTransition
      key={`${layout}-${page}`}
      enter={{ "nav-forward": "nav-forward", "nav-back": "nav-back", default: "page-fade" }}
      exit={{ "nav-forward": "nav-forward", "nav-back": "nav-back", default: "page-fade" }}
      default="none"
    >
      {/* Wide screens: the mushaf page on the left, recitation and translation in a
          column on the right that scrolls on its own. Phones: one column. */}
      <div className="mx-auto max-w-[38rem] xl:grid xl:max-w-[84rem] xl:grid-cols-[minmax(0,38rem)_minmax(20rem,1fr)] xl:items-start xl:gap-8">
        <div className="min-w-0">
          <header className="mb-4 flex items-center justify-between gap-3">
            <Link
              href={`/quran/${config.key}`}
              className="neu-raised-sm neu-press inline-flex min-h-11 items-center gap-2 px-3.5 text-sm font-semibold"
            >
              <ListIcon size={18} weight="bold" aria-hidden />
              Surahs
            </Link>
            <div className="flex min-w-0 items-center gap-3">
              <div className="min-w-0 text-right">
                <h1 className="truncate font-semibold">{surahsHere}</h1>
                <p className="truncate text-xs text-muted">
                  {juz ? `Juz ${juz.number} · ` : ""}Page {page} · {config.name}
                </p>
                {rukuLabel && <p className="truncate text-xs font-semibold text-accent">{rukuLabel}</p>}
              </div>
              <div className="flex shrink-0 gap-2">
                <BookmarkButton layout={config.key} page={page} label={surahsHere} />
                <MushafFitToggle />
                <MushafLinesToggle compact />
              </div>
            </div>
          </header>

          <ReaderControls layout={config.key} page={page} totalPages={data.totalPages}>
            <article
              aria-label={`Page ${page}`}
              className="mushaf-frame mushaf-fit neu-raised grain bg-raised px-3 py-3 sm:px-6 sm:py-7"
              // Page height divided by page width, so "fit page" can size it to the screen.
              style={{ ["--page-ratio" as string]: (config.lines * config.scale * 1.95) / 100 + 0.05 }}
            >
              <div className="relative z-[2]">
                <MushafPage
                  config={config}
                  page={page}
                  rows={data.rows}
                  chapterNames={chapterNames}
                  bismillah={bismillah}
                />
              </div>
            </article>
          </ReaderControls>
        </div>

        <aside
          aria-label="Recitation and translation"
          className="min-w-0 xl:sticky xl:top-2 xl:-mx-4 xl:-mt-4 xl:max-h-[calc(100svh-1rem)] xl:overflow-y-auto xl:overscroll-contain xl:p-4 xl:[&>*:first-child]:mt-0"
        >
          <Suspense fallback={<div className="neu-raised mt-4 h-20 motion-safe:animate-pulse" aria-label="Loading recitation" />}>
            <PageAudio
              layout={config.key}
              page={page}
              totalPages={data.totalPages}
              firstKey={data.firstKey}
              lastKey={data.lastKey}
              surahNames={surahNames}
            />
          </Suspense>

          <Suspense fallback={<div className="neu-raised mt-4 h-40 motion-safe:animate-pulse" aria-label="Loading translation" />}>
            <PageTranslations mushaf={config.key} page={page} surahNames={surahNames} rukus={rukus} />
          </Suspense>

          {config.font.type === "per-page" && config.font.version === "v4" && <TajweedLegend />}

          <p className="mt-6 text-center text-xs text-muted">
            <span data-tr-lang="ur" lang="ur" dir="rtl" className="urdu-text">
              آیت کے نشان پر «ع» رکوع ختم ہونے کی علامت ہے، اور نشان کے نیچے کا عدد سورت میں اس رکوع کا نمبر ہے۔
            </span>
            <span data-tr-lang="en">
              «ع» on an ayah marker shows where a ruku ends; the number under the marker is that ruku’s number in the surah.
            </span>
          </p>
          <p className="mt-2 text-center text-xs text-muted">
            Quran text, layout, fonts, word-by-word meanings and recitation ({RECITER.name}) provided by Quran
            Foundation. Shown unaltered. Tap any word to see its meaning.
            {config.layoutSource === "qul" &&
              " Page and line layout of the Taj Company 13-line mushaf from the Quranic Universal Library (qul.tarteel.ai)."}
          </p>
        </aside>
      </div>
    </ViewTransition>
  );
}

/** The page's recitation loads after the page itself, so reading is never held up by audio. */
async function PageAudio({
  layout,
  page,
  totalPages,
  firstKey,
  lastKey,
  surahNames,
}: {
  layout: MushafKey;
  page: number;
  totalPages: number;
  firstKey: string;
  lastKey: string;
  surahNames: Record<number, string>;
}) {
  if (!firstKey || !lastKey) return null;
  const [ayat, reciters] = await Promise.all([
    getRecitationRange(firstKey, lastKey, undefined, true).catch(() => []),
    getReciters().catch(() => []),
  ]);
  return (
    <PageRecitation
      layout={layout}
      page={page}
      totalPages={totalPages}
      ayat={ayat}
      reciters={reciters}
      defaultReciter={RECITER}
      firstKey={firstKey}
      lastKey={lastKey}
      surahNames={surahNames}
    />
  );
}

/** The translation under the page loads on its own, so the page shows first. */
async function PageTranslations({
  mushaf,
  page,
  surahNames,
  rukus,
}: {
  mushaf: MushafKey;
  page: number;
  surahNames: Record<number, string>;
  rukus: Ruku[];
}) {
  const ayat = await getMushafPageTranslations(mushaf, page).catch(() => []);
  const rukuEnds = Object.fromEntries(rukus.map((r) => [`${r.surah}:${r.lastAyah}`, r]));
  return <PageTranslation mushaf={mushaf} page={page} ayat={ayat} surahNames={surahNames} rukuEnds={rukuEnds} />;
}

/**
 * Which rukus this page shows, e.g. "Ruku 2–3 of 40", or per surah when the
 * page holds more than one: "Al-Mulk ruku 2 of 2 · Al-Qalam ruku 1 of 2".
 */
function describeRukus(rukus: Ruku[], surahNames: Record<number, string>, perSurah: boolean): string {
  const bySurah = new Map<number, Ruku[]>();
  for (const r of rukus) bySurah.set(r.surah, [...(bySurah.get(r.surah) ?? []), r]);
  return [...bySurah.entries()]
    .map(([surah, list]) => {
      const first = list[0].surahRuku;
      const last = list[list.length - 1].surahRuku;
      const range = first === last ? `${first}` : `${first}–${last}`;
      const label = `ruku ${range} of ${list[0].surahRukus}`;
      return perSurah ? `${surahNames[surah] ?? `Surah ${surah}`} ${label}` : `R${label.slice(1)}`;
    })
    .join(" · ");
}

function ReaderSkeleton() {
  return (
    <div className="mx-auto max-w-[38rem]" aria-label="Loading page">
      <div className="neu-inset mb-4 h-11 w-40 motion-safe:animate-pulse" />
      <div className="neu-raised h-[70vh] motion-safe:animate-pulse" />
    </div>
  );
}
