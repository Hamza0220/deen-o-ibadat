import {
  BookOpenTextIcon,
  CheckIcon,
  DropIcon,
  FootprintsIcon,
  HandHeartIcon,
  HandsPrayingIcon,
  HourglassIcon,
  LockSimpleIcon,
  MicrophoneStageIcon,
  MosqueIcon,
  PenNibIcon,
  QuotesIcon,
  ShieldCheckIcon,
  SparkleIcon,
  SunHorizonIcon,
  TextAaIcon,
  TreeIcon,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import type { StageIcon } from "@/lib/kids/stages";

/**
 * A stage's round clay medallion: its icon, its number, and its state (done, current or locked).
 * Icons only: no people, faces, prophets or angels (kids-world-plan.md §6.3).
 */

const ICONS: Record<StageIcon, Icon> = {
  bismillah: PenNibIcon,
  one: SparkleIcon,
  letters: TextAaIcon,
  fatiha: BookOpenTextIcon,
  purpose: HandsPrayingIcon,
  prophet: MosqueIcon,
  kindness: HandHeartIcon,
  kawthar: DropIcon,
  asr: HourglassIcon,
  jannah: TreeIcon,
  nas: ShieldCheckIcon,
  falaq: SunHorizonIcon,
  recite: MicrophoneStageIcon,
  "salah-steps": FootprintsIcon,
  "salah-words": QuotesIcon,
};

export type StageState = "done" | "current" | "open" | "locked";

export function StageMedallion({
  icon,
  hue,
  number,
  state,
  size = "md",
}: {
  icon: StageIcon;
  hue: string;
  number: number;
  state: StageState;
  size?: "md" | "lg";
}) {
  const StageGlyph = ICONS[icon];
  const locked = state === "locked";
  const box = size === "lg" ? "size-28" : "size-20";
  const glyph = size === "lg" ? "size-14" : "size-10";
  return (
    <span className={`relative grid shrink-0 place-items-center ${box}`}>
      {state === "current" && (
        <span aria-hidden className="kw-pulse-ring absolute inset-0 rounded-full border-[3px] border-[#f5c451]" />
      )}
      {state === "done" && (
        <span aria-hidden className="absolute -inset-2 rounded-full bg-[radial-gradient(circle,rgba(245,196,81,0.55),transparent_70%)]" />
      )}
      <span
        className={`clay relative grid size-full place-items-center rounded-full ${state === "done" ? "ring-4 ring-[#f5c451]" : ""}`}
        style={{ ["--clay" as string]: locked ? "#a9abc8" : hue }}
      >
        <StageGlyph weight="duotone" className={`${glyph} ${locked ? "text-[#2a2350]/40" : "text-[#2a2350]"}`} aria-hidden />
      </span>
      {locked && (
        <span aria-hidden className="absolute -bottom-1 -right-1 grid size-8 place-items-center rounded-full bg-[#2a2350] text-[#fff4dc]">
          <LockSimpleIcon weight="bold" className="size-4" />
        </span>
      )}
      <span
        aria-hidden
        className="absolute -left-1 -top-1 grid size-8 place-items-center rounded-full border-2 border-[#fff4dc] bg-[#2a2350] text-sm font-extrabold text-[#fff4dc]"
      >
        {number}
      </span>
      {state === "done" && (
        <span aria-hidden className="absolute -bottom-1 -right-1 grid size-8 place-items-center rounded-full bg-[#2f8f5b] text-white">
          <CheckIcon weight="bold" className="size-5" />
        </span>
      )}
    </span>
  );
}
