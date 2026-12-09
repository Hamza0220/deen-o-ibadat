import Link from "next/link";
import {
  ArrowRightIcon,
  BookOpenTextIcon,
  ChalkboardTeacherIcon,
  FootprintsIcon,
  MicrophoneStageIcon,
} from "@phosphor-icons/react/ssr";
import { STAGES } from "@/lib/kids/stages";
import { cn } from "@/lib/cn";
import { Stars } from "./Scenery";
import { Siraj } from "./Siraj";

/**
 * The door into Noor World from the grown-ups' app. Noor World is its own space for children, so it gets
 * its own night-sky card (the same in every theme) instead of a line in a menu.
 * - "sidebar": compact, at the top of the desktop sidebar
 * - "feature": large, on the dashboard and the More page
 */
export function NoorWorldCard({ variant, className }: { variant: "sidebar" | "feature"; className?: string }) {
  if (variant === "sidebar") {
    return (
      <Link
        href="/kids"
        className={cn(
          "group relative isolate flex min-h-16 items-center gap-3 overflow-hidden rounded-[1.25rem] px-3 py-2.5 text-[#fff8e6] shadow-[0_10px_24px_-14px_rgba(11,16,38,0.9)] ring-1 ring-[#f5c451]/35 transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c451]",
          className,
        )}
      >
        <span aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(135deg,#0b1026_0%,#2a2350_60%,#5b3f7e_100%)]" />
        <Stars className="pointer-events-none absolute inset-0 -z-10 opacity-70" count={14} />
        <Siraj gradientId="siraj-sidebar" className="w-8 shrink-0" />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block text-sm font-semibold">Noor World</span>
          <span className="block text-xs text-[#f5c451]">For children</span>
        </span>
        <ArrowRightIcon size={16} weight="bold" className="shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </Link>
    );
  }

  return (
    <section
      aria-labelledby="noor-world-card"
      className={cn(
        "relative isolate overflow-hidden rounded-[var(--radius-card,1.75rem)] p-6 text-[#fff8e6] shadow-[0_24px_48px_-28px_rgba(11,16,38,0.9)] ring-1 ring-[#f5c451]/30 sm:p-8",
        className,
      )}
    >
      <span aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(160deg,#0b1026_0%,#1b1d52_45%,#3d2f72_80%,#8f5a86_100%)]" />
      <Stars className="pointer-events-none absolute inset-0 -z-10" count={40} />

      <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <Siraj gradientId="siraj-feature" className="kw-float w-16 shrink-0 sm:w-20" style={{ animationDuration: "3.2s" }} />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#f5c451]">
            For children ·{" "}
            <span lang="ur" className="urdu-text normal-case tracking-normal">
              بچوں کے لیے
            </span>
          </p>
          <h2 id="noor-world-card" className="font-display-tight mt-2 text-3xl font-semibold sm:text-4xl">
            Noor World <span lang="ur" className="urdu-text text-2xl text-[#f5c451]">نور کی دنیا</span>
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-white/80">
            A separate, gentle world where children learn step by step: the first ayat, the Arabic letters, reciting
            with a Qari, and how to pray. {STAGES.length} stages, each child with their own profile on this device.
          </p>
          <ul className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
            <li className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">
              <BookOpenTextIcon size={14} weight="duotone" aria-hidden /> Quran basics
            </li>
            <li className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">
              <MicrophoneStageIcon size={14} weight="duotone" aria-hidden /> Qirat with tajweed colours
            </li>
            <li className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">
              <ChalkboardTeacherIcon size={14} weight="duotone" aria-hidden /> Noorani Qaida tutor
            </li>
            <li className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">
              <FootprintsIcon size={14} weight="duotone" aria-hidden /> Namaz step by step
            </li>
          </ul>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:items-end">
          <Link
            href="/kids"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#f5c451] px-6 text-sm font-semibold text-[#2a2350] shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_8px_18px_-8px_rgba(245,196,81,0.8)] transition-transform hover:-translate-y-0.5"
          >
            Open Noor World
            <ArrowRightIcon size={16} weight="bold" aria-hidden />
          </Link>
          <Link
            href="/profiles"
            className="inline-flex min-h-11 items-center justify-center rounded-full px-4 text-sm font-semibold text-white/85 hover:bg-white/10"
          >
            Add a child&apos;s profile
          </Link>
        </div>
      </div>
    </section>
  );
}
