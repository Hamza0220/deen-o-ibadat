import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BookOpenTextIcon,
  HeadphonesIcon,
  ScrollIcon,
  TranslateIcon,
} from "@phosphor-icons/react/ssr";
import { PageTransition } from "@/components/app/PageTransition";
import { ClassicalTafsir, ClassicalTafsirSkeleton } from "@/components/tonight/ClassicalTafsir";
import { FamilyCards } from "@/components/tonight/FamilyCards";
import { MasjidPaceCard } from "@/components/tonight/MasjidPaceCard";
import { NightSetup } from "@/components/tonight/NightSetup";
import { RecitationPlayer } from "@/components/tonight/RecitationPlayer";
import { SourceText, TonightAyah } from "@/components/tonight/TonightAyah";
import { CatchUpCard, MarkNightDoneButton } from "@/components/tonight/TonightProgress";
import { TranslationToggle } from "@/components/tonight/TranslationToggle";
import { IconBadge } from "@/components/ui/IconBadge";
import { Notice } from "@/components/ui/Notice";
import { describeJuz, getChapters, getJuzs } from "@/lib/quran/structure";
import {
  getJuzAudio,
  getJuzVerses,
  getSurahNote,
  getTafsir,
  RECITER,
  TAFSIRS,
} from "@/lib/quran/tonight";
import { getJuzVocabulary } from "@/lib/quran/juz-words";
import { getReciters } from "@/lib/quran/recitation";
import { TRANSLATIONS } from "@/lib/quran/verses";
import { isValidNight, TOTAL_NIGHTS } from "@/lib/ramadan";

export const metadata = { title: "Tonight", other: { google: "notranslate" } };

/** How many ayat open tonight's brief ("where tonight begins"). */
const OPENING_AYAT = 3;

export default function TonightNightPage({ params }: PageProps<"/tonight/[night]">) {
  return (
    <PageTransition>
      <Suspense fallback={<TonightSkeleton />}>
        <Tonight params={params} />
      </Suspense>
    </PageTransition>
  );
}

async function Tonight({ params }: { params: Promise<{ night: string }> }) {
  const night = Number((await params).night);
  if (!isValidNight(night)) notFound();

  // One night = one juz (the most common Taraweeh pace).
  const [juzs, chapters, verses, tracks, reciters] = await Promise.all([
    getJuzs(),
    getChapters(),
    getJuzVerses(night),
    getJuzAudio(night).catch(() => []),
    getReciters().catch(() => []),
  ]);
  const juz = juzs.find((j) => j.number === night);
  if (!juz || verses.length === 0) notFound();

  const chapterById = new Map(chapters.map((c) => [c.id, c]));
  const surahIds = Object.keys(juz.verseMapping)
    .map(Number)
    .sort((a, b) => a - b);
  const surahNames = Object.fromEntries(surahIds.map((id) => [id, chapterById.get(id)?.nameSimple ?? `Surah ${id}`]));
  const audioByKey = new Map(tracks.map((t) => [t.key, t.url]));
  const opening = verses.slice(0, OPENING_AYAT);
  const sajdahAyat = verses.filter((v) => v.sajdah);

  const [tafsirEn, tafsirUr, notes] = await Promise.all([
    getTafsir(opening[0].key, "en").catch(() => null),
    getTafsir(opening[0].key, "ur").catch(() => null),
    Promise.all(surahIds.map((id) => getSurahNote(id).catch(() => null))),
  ]);

  // Ayat grouped by surah for the full list.
  const bySurah = surahIds.map((id) => ({
    id,
    verses: verses.filter((v) => Number(v.key.split(":")[0]) === id),
  }));

  return (
    <>
      <header className="mb-6 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Tonight&apos;s brief</p>
          <h1 className="font-display-tight mt-2 text-4xl font-semibold sm:text-5xl">
            Night {night} · Juz {juz.number}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {describeJuz(juz, chapters)} · {juz.versesCount} ayat
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <MarkNightDoneButton night={night} />
          <TranslationToggle />
        </div>
      </header>

      <Notice tone="info" className="mb-6">
        Read or listen before Taraweeh. Once the prayer starts, put your phone away and listen to the imam.
      </Notice>

      <MasjidPaceCard currentJuz={night} />
      <CatchUpCard night={night} />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="grid min-w-0 content-start gap-6 lg:col-span-2">
          <section aria-labelledby="listen-title" className="neu-raised grain bg-raised p-6 sm:p-8">
            <div className="relative z-[2]">
              <div className="mb-6 flex items-start justify-between gap-4">
                <div>
                  <h2 id="listen-title" className="font-display-tight text-3xl font-semibold">
                    Listen to tonight&apos;s recitation
                  </h2>
                  <p className="mt-1 text-sm text-muted">The full juz, ayah by ayah, in the reciter you choose.</p>
                </div>
                <IconBadge size="lg">
                  <HeadphonesIcon size={26} weight="duotone" />
                </IconBadge>
              </div>
              <RecitationPlayer
                tracks={tracks}
                juz={night}
                reciters={reciters}
                defaultReciter={RECITER}
                surahNames={surahNames}
              />
            </div>
          </section>

          <Suspense fallback={<div className="neu-raised h-40 animate-pulse" />}>
            <WordsTeaser night={night} />
          </Suspense>

          <section aria-labelledby="begin-title">
            <h2 id="begin-title" className="mb-1 text-xl font-semibold">
              Where tonight begins
            </h2>
            <p className="mb-4 text-sm text-muted">The first ayat the imam will recite tonight.</p>
            <div className="grid gap-5">
              {opening.map((v) => (
                <TonightAyah
                  key={v.key}
                  verse={v}
                  audioUrl={audioByKey.get(v.key)}
                  surahName={surahNames[Number(v.key.split(":")[0])]}
                />
              ))}
            </div>
            {(tafsirEn || tafsirUr) && (
              <details className="neu-raised mt-5 p-5 sm:p-6">
                <summary className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
                  <ScrollIcon size={20} weight="light" className="text-accent" aria-hidden />
                  <span data-tr-lang="en">Tafsir of {(tafsirEn?.keys ?? [opening[0].key]).join(", ")}</span>
                  <span data-tr-lang="ur">Tafsir of {(tafsirUr?.keys ?? [opening[0].key]).join(", ")}</span>
                </summary>
                <div className="mt-4 border-t border-line pt-4">
                  {tafsirEn ? (
                    <div data-tr-lang="en">
                      <SourceText blocks={tafsirEn.blocks} lang="en" />
                      <p className="mt-4 text-xs text-muted">Tafsir: {TAFSIRS.en.name}, via Quran Foundation.</p>
                    </div>
                  ) : (
                    <p data-tr-lang="en" className="text-sm text-muted">No English tafsir for this ayah.</p>
                  )}
                  {tafsirUr ? (
                    <div data-tr-lang="ur">
                      <SourceText blocks={tafsirUr.blocks} lang="ur" />
                      <p className="mt-4 text-xs text-muted">Tafsir: {TAFSIRS.ur.name}, via Quran Foundation.</p>
                    </div>
                  ) : (
                    <p data-tr-lang="ur" className="text-sm text-muted">No Urdu tafsir for this ayah.</p>
                  )}
                </div>
              </details>
            )}
            <Suspense fallback={<ClassicalTafsirSkeleton />}>
              <ClassicalTafsir verseKey={opening[0].key} arabic={opening[0].arabic} />
            </Suspense>
          </section>

          <Suspense fallback={<div className="neu-raised h-52 motion-safe:animate-pulse" />}>
            <FamilySection
              night={night}
              surahList={surahIds.map((id) => surahNames[id]).join(", ")}
              openingKey={opening[0].key}
              sajdahKeys={sajdahAyat.map((v) => v.key)}
            />
          </Suspense>

          <section aria-labelledby="all-title">
            <h2 id="all-title" className="mb-1 text-xl font-semibold">
              All ayat tonight
            </h2>
            <p className="mb-4 text-sm text-muted">Arabic with your chosen translation, surah by surah.</p>
            <div className="grid gap-4">
              {bySurah.map(({ id, verses: list }) => (
                <details key={id} className="neu-raised px-5 sm:px-6">
                  <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-3 py-3">
                    <span className="font-semibold">
                      {surahNames[id]}{" "}
                      <span className="font-normal text-muted">
                        {list[0]?.key} to {list[list.length - 1]?.key}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm text-muted">{list.length} ayat</span>
                  </summary>
                  <div className="divide-y divide-[var(--line)] border-t border-line">
                    {list.map((v) => (
                      <TonightAyah key={v.key} verse={v} surahName={surahNames[id]} compact />
                    ))}
                  </div>
                </details>
              ))}
            </div>
          </section>
        </div>

        {/* Side column */}
        <aside className="grid min-w-0 content-start gap-6" aria-label="Night details">
          <section aria-labelledby="nights-title" className="neu-raised p-6">
            <h2 id="nights-title" className="mb-1 text-lg font-semibold">
              Your 30 nights
            </h2>
            <p className="mb-5 text-sm text-muted">Pick any night. No streaks, no pressure.</p>
            <NightSetup night={night} />
            <div className="mt-6 flex justify-between gap-3 border-t border-line pt-4">
              {night > 1 ? (
                <Link
                  href={`/tonight/${night - 1}`}
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-muted hover:text-text"
                >
                  <ArrowLeftIcon size={16} aria-hidden /> Night {night - 1}
                </Link>
              ) : (
                <span />
              )}
              {night < TOTAL_NIGHTS && (
                <Link
                  href={`/tonight/${night + 1}`}
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-muted hover:text-text"
                >
                  Night {night + 1} <ArrowRightIcon size={16} aria-hidden />
                </Link>
              )}
            </div>
          </section>

          <section aria-labelledby="surahs-title" className="neu-raised p-6">
            <h2 id="surahs-title" className="mb-4 text-lg font-semibold">
              Surahs tonight
            </h2>
            <ul className="grid gap-3">
              {surahIds.map((id, i) => {
                const chapter = chapterById.get(id);
                const note = notes[i];
                const range = juz.verseMapping[String(id)];
                return (
                  <li key={id} className="neu-inset p-4">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="font-semibold">{chapter?.nameSimple}</p>
                      <p lang="ar" dir="rtl" translate="no" className="text-lg" style={{ fontFamily: "var(--nf-quran)" }}>
                        {chapter?.nameArabic}
                      </p>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {chapter?.translatedNameUr ? (
                        <>
                          <span data-tr-lang="ur" lang="ur" dir="rtl">
                            {chapter.translatedNameUr}
                          </span>
                          <span data-tr-lang="en">{chapter.translatedName}</span>
                        </>
                      ) : (
                        chapter?.translatedName
                      )}{" "}
                      · ayat {range}
                      {range?.startsWith("1-") ? " · begins tonight" : ""}
                    </p>
                    {note && (
                      <details className="mt-3">
                        <summary className="min-h-11 cursor-pointer pt-2 text-sm font-semibold text-accent">
                          About this surah
                        </summary>
                        <div className="mt-2 text-sm">
                          <SourceText blocks={note.blocks} lang="en" />
                          <p className="mt-3 text-xs text-muted">Source: {note.source}, via Quran Foundation.</p>
                        </div>
                      </details>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          {sajdahAyat.length > 0 && (
            <section aria-labelledby="listen-for-title" className="neu-raised p-6">
              <h2 id="listen-for-title" className="mb-2 text-lg font-semibold">
                Listen for
              </h2>
              <p className="text-sm leading-6 text-muted">
                A sajdah (prostration) ayah is recited tonight at{" "}
                <span className="font-semibold text-text">{sajdahAyat.map((v) => v.key).join(", ")}</span>. The imam
                will go into prostration there.
              </p>
            </section>
          )}

          <section aria-labelledby="sources-title" className="neu-raised p-6 text-sm">
            <h2 id="sources-title" className="mb-3 flex items-center gap-2 text-lg font-semibold">
              <BookOpenTextIcon size={20} weight="light" className="text-accent" aria-hidden />
              Sources
            </h2>
            <ul className="grid gap-2 leading-6 text-muted">
              <li>Arabic text: Quran Foundation, shown unaltered.</li>
              <li>
                Translations: {TRANSLATIONS.en.name} (English), {TRANSLATIONS.ur.name} (Urdu).
              </li>
              <li>
                Tafsir: {TAFSIRS.en.name}; {TAFSIRS.ur.name}.
              </li>
              <li>Recitation: {RECITER.name} by default, or the reciter you choose; audio via Quran Foundation.</li>
              <li>Classical tafsir passages: Qaf library (qaf.ai), original Arabic, unaltered.</li>
            </ul>
            <p className="mt-4 text-xs leading-5 text-muted">
              Every ayah, translation, word meaning and tafsir passage here is shown unaltered from its source — never
              summarised or rewritten by AI. Have a question about tonight&apos;s portion?{" "}
              <Link href="/ask" className="font-semibold text-accent underline-offset-4 hover:underline">
                Ask a teacher
              </Link>
              .
            </p>
          </section>
        </aside>
      </div>

      <p className="mt-10 text-center text-xs text-muted">
        Study aid based on Quran Foundation sources. Not a replacement for tafsir or a fatwa.
      </p>
    </>
  );
}

/** Family table conversation prompts grounded in tonight's cached Quran Foundation words and surahs. */
async function FamilySection({
  night,
  surahList,
  openingKey,
  sajdahKeys,
}: {
  night: number;
  surahList: string;
  openingKey: string;
  sajdahKeys: string[];
}) {
  const vocab = await getJuzVocabulary(night).catch(() => null);
  const words = (vocab?.words ?? []).slice(0, 3).map((w) => ({ text: w.text, en: w.en, ur: w.ur }));
  return (
    <FamilyCards
      night={night}
      surahList={surahList}
      openingKey={openingKey}
      sajdahKeys={sajdahKeys}
      words={words}
    />
  );
}

/** A peek at tonight's most frequent words, leading to the review page. */
async function WordsTeaser({ night }: { night: number }) {
  const vocabulary = await getJuzVocabulary(night).catch(() => null);
  if (!vocabulary || vocabulary.words.length === 0) return null;
  const share = Math.round((vocabulary.covered / vocabulary.totalWords) * 100);
  return (
    <section aria-labelledby="words-title" className="neu-raised p-6 sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="words-title" className="text-xl font-semibold">
            Tonight&apos;s words
          </h2>
          <p className="mt-1 text-sm text-muted">
            {vocabulary.words.length} words make up {share}% of what you will hear tonight. Learn them before Taraweeh.
          </p>
        </div>
        <IconBadge>
          <TranslateIcon size={22} weight="duotone" />
        </IconBadge>
      </div>
      <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {vocabulary.words.slice(0, 6).map((w) => (
          <li key={w.id} className="neu-inset flex flex-col items-center rounded-2xl px-2 py-3 text-center">
            <span lang="ar" dir="rtl" translate="no" className="quran-text text-2xl leading-[1.7]">
              {w.text}
            </span>
            <span className="line-clamp-1 text-xs font-semibold text-muted">{w.en}</span>
          </li>
        ))}
      </ul>
      <Link
        href={`/tonight/${night}/words`}
        className="metal-gold mt-5 inline-flex min-h-12 items-center gap-2 rounded-full px-6 text-sm font-semibold"
      >
        Learn tonight&apos;s words <ArrowRightIcon size={16} weight="bold" aria-hidden />
      </Link>
    </section>
  );
}

function TonightSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading tonight" className="grid gap-6 lg:grid-cols-3">
      <div className="grid gap-6 lg:col-span-2">
        <div className="neu-inset h-24 motion-safe:animate-pulse" />
        <div className="neu-raised h-64 motion-safe:animate-pulse" />
        <div className="neu-raised h-80 motion-safe:animate-pulse" />
      </div>
      <div className="grid content-start gap-6">
        <div className="neu-raised h-80 motion-safe:animate-pulse" />
        <div className="neu-raised h-48 motion-safe:animate-pulse" />
      </div>
    </div>
  );
}
