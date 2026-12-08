import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MapTrifoldIcon } from "@phosphor-icons/react/ssr";
import { LessonCards } from "@/components/kids/LessonCards";
import { NightLoading } from "@/components/kids/NoorWorld";
import { WithSalawat } from "@/components/kids/Salawat";
import { StageMedallion } from "@/components/kids/StageMedallion";
import { getStageContent, TRANSLATION_NAMES, URDU_VOICE } from "@/lib/kids/content";
import { getStage, nextStage, STAGES, type Stage } from "@/lib/kids/stages";
import { RECITER } from "@/lib/quran/tonight";

export const metadata = { title: "Stage", other: { google: "notranslate" } };

/** Every stage is built ahead of time. */
export function generateStaticParams() {
  return STAGES.map((stage) => ({ stage: stage.id }));
}

/** One stage of Noor World: short ayat to hear and understand, their words, one question, and noor. */
export default function StagePage({ params }: PageProps<"/kids/[stage]">) {
  return (
    <Suspense fallback={<NightLoading />}>
      <StageScene params={params} />
    </Suspense>
  );
}

async function StageScene({ params }: { params: Promise<{ stage: string }> }) {
  const stage = getStage((await params).stage);
  if (!stage) notFound();

  return (
    <div className="relative isolate flex min-h-svh flex-1 flex-col">
      <div
        aria-hidden
        className="absolute inset-0 -z-20 bg-[linear-gradient(180deg,#0b1026_0%,#1b1d52_35%,#3d2f72_70%,#8f5a86_100%)]"
      />

      <header className="sticky top-0 z-20 px-3 pt-3">
        <nav aria-label="Noor World" className="liquid-glass mx-auto flex max-w-xl items-center gap-3 bg-[#0b1026]/40 px-2 py-1.5">
          <Link
            href="/kids"
            data-tour="map"
            className="flex min-h-14 items-center gap-2 rounded-2xl px-3 font-bold text-[#fff8e6] transition-colors hover:bg-white/10"
          >
            <MapTrifoldIcon weight="duotone" className="size-7" aria-hidden />
            <span className="leading-tight">
              Map
              <span lang="ur" className="urdu-text block text-sm font-normal leading-[1.8] text-[#f5c451]">
                نقشہ
              </span>
            </span>
          </Link>
          <p className="ml-auto pr-3 text-right text-sm font-bold leading-tight text-[#fff8e6]">
            Stage {stage.number} of {STAGES.length}
            <span lang="ur" className="urdu-text block text-sm font-normal leading-[1.8] text-[#f5c451]">
              مرحلہ {stage.number}
            </span>
          </p>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 px-4 pb-16">
        <div className="kw-rise mt-6 flex flex-col items-center text-center">
          <StageMedallion icon={stage.icon} hue={stage.hue} number={stage.number} state="open" size="lg" />
          <h1 className="mt-3 font-display-tight text-4xl font-semibold text-[#fff8e6] sm:text-5xl">
            <WithSalawat text={stage.en} />
          </h1>
          <p lang="ur" className="urdu-text text-3xl leading-[2.3] text-[#f5c451]">
            <WithSalawat text={stage.ur} />
          </p>
          <p className="text-base font-semibold text-white/85">
            <WithSalawat text={stage.lineEn} />
          </p>
          <p lang="ur" className="urdu-text text-lg text-white/80">
            <WithSalawat text={stage.lineUr} />
          </p>
        </div>
        <Suspense fallback={<LessonsLoading />}>
          <Lessons stage={stage} />
        </Suspense>
      </main>
    </div>
  );
}

async function Lessons({ stage }: { stage: Stage }) {
  const content = await getStageContent(stage);
  const next = nextStage(stage.id);
  return (
    <LessonCards
      stage={stage}
      content={content}
      next={next ? { id: next.id, en: next.en, ur: next.ur } : null}
      credits={{ reciter: RECITER.name, ur: TRANSLATION_NAMES.ur, en: TRANSLATION_NAMES.en, urduVoice: URDU_VOICE.name }}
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
