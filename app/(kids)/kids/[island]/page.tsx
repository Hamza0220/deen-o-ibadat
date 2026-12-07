import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeftIcon } from "@phosphor-icons/react/ssr";
import { Landmark } from "@/components/kids/Landmark";
import { LessonCards } from "@/components/kids/LessonCards";
import { NightLoading } from "@/components/kids/NoorWorld";
import { DawnValley } from "@/components/kids/Scenery";
import { getIslandContent, TRANSLATION_NAMES } from "@/lib/kids/content";
import { getIsland, ISLANDS, nextIsland, type Island } from "@/lib/kids/islands";
import { RECITER } from "@/lib/quran/tonight";

export const metadata = { title: "Island", other: { google: "notranslate" } };

/** Every open island is built ahead of time. */
export function generateStaticParams() {
  return ISLANDS.filter((island) => island.ready).map((island) => ({ island: island.id }));
}

/** One island of Noor World: its landmark, then the Listen, Words, Remember and Noor collected cards. */
export default function IslandPage({ params }: PageProps<"/kids/[island]">) {
  return (
    <Suspense fallback={<NightLoading />}>
      <IslandScene params={params} />
    </Suspense>
  );
}

async function IslandScene({ params }: { params: Promise<{ island: string }> }) {
  const island = getIsland((await params).island);
  if (!island || !island.ready) notFound();

  return (
    <div className="relative isolate flex min-h-svh flex-1 flex-col">
      <DawnValley className="fixed inset-0 -z-20" />
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 bg-[#0b1026]/45" />

      <header className="sticky top-0 z-20 px-3 pt-3">
        <div className="liquid-glass mx-auto flex max-w-xl items-center gap-3 px-2 py-2">
          <Link
            href="/kids"
            className="inline-flex min-h-12 items-center gap-2 rounded-full px-4 font-bold text-[#fff8e6] transition-colors hover:bg-white/10"
          >
            <ArrowLeftIcon weight="bold" className="size-5" aria-hidden />
            Map
            <span lang="ur" className="urdu-text text-sm font-normal text-[#f5c451]">
              نقشہ
            </span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 px-4 pb-16">
        <div className="kw-rise mt-4 text-center">
          <Landmark kind={island.landmark} hue={island.hue} className="kw-float mx-auto size-40" />
          <h1 className="font-display-tight text-4xl font-semibold text-[#fff8e6] sm:text-5xl">{island.en}</h1>
          <p lang="ur" dir="rtl" className="urdu-text text-3xl leading-[2.4] text-[#f5c451]">
            {island.ur}
          </p>
          <p className="mt-1 text-base font-semibold text-white/85">{island.lineEn}</p>
          <p lang="ur" dir="rtl" className="urdu-text text-lg text-white/80">
            {island.lineUr}
          </p>
        </div>
        <Suspense fallback={<LessonsLoading />}>
          <Lessons island={island} />
        </Suspense>
      </main>
    </div>
  );
}

async function Lessons({ island }: { island: Island }) {
  const content = await getIslandContent(island);
  const next = nextIsland(island.id);
  return (
    <LessonCards
      island={island}
      content={content}
      next={next ? { id: next.id, en: next.en, ur: next.ur } : null}
      credits={{ reciter: RECITER.name, ur: TRANSLATION_NAMES.ur, en: TRANSLATION_NAMES.en }}
    />
  );
}

function LessonsLoading() {
  return (
    <div className="kw-card mt-10 h-80 animate-pulse opacity-60" role="status">
      <span className="sr-only">Loading the lesson</span>
    </div>
  );
}
