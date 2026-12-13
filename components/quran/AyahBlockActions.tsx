"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { BookOpenTextIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { adultKey, subscribeProfiles } from "@/lib/profiles";
import { DEFAULT_MUSHAF, getMushafConfig } from "@/lib/quran/mushaf-config";
import { CopyShareAyahButtons } from "./AyahTools";
import { LAST_READ_EVENT, LAST_READ_KEY } from "./ReaderControls";
import { SingleAyahAudioButton } from "./SingleAyahAudioButton";

function readLayout(): string {
  try {
    const raw = window.localStorage.getItem(adultKey(LAST_READ_KEY));
    const parsed = raw ? (JSON.parse(raw) as { layout?: string }) : null;
    return (parsed?.layout && getMushafConfig(parsed.layout)?.key) || DEFAULT_MUSHAF;
  } catch {
    return DEFAULT_MUSHAF;
  }
}

function subscribeLayout(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key.startsWith(LAST_READ_KEY)) onChange();
  };
  const offProfiles = subscribeProfiles(onChange);
  window.addEventListener(LAST_READ_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    offProfiles();
    window.removeEventListener(LAST_READ_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * Interactive tools under an AyahBlock: Listen (human recitation), Open in
 * the active profile's mushaf at the exact ayah, Copy, and Share.
 */
export function AyahBlockActions({
  ayahKey,
  arabic,
  en,
  ur,
  align = "start",
}: {
  ayahKey: string;
  arabic: string;
  en: string;
  ur: string;
  align?: "start" | "center";
}) {
  const layout = useSyncExternalStore(subscribeLayout, readLayout, () => DEFAULT_MUSHAF);
  const mushafHref = `/api/quran/goto?key=${encodeURIComponent(ayahKey)}&layout=${encodeURIComponent(layout)}`;

  return (
    <div
      className={cn(
        "mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4",
        align === "center" ? "justify-center" : "justify-start",
      )}
    >
      <SingleAyahAudioButton ayahKey={ayahKey} />
      <Link
        href={mushafHref}
        prefetch={false}
        className="neu-raised-sm neu-press inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-muted hover:text-text"
      >
        <BookOpenTextIcon size={15} aria-hidden />
        <span>Open in mushaf</span>
      </Link>
      <CopyShareAyahButtons
        ayahKey={ayahKey}
        surahName="Quran"
        arabic={arabic}
        en={en}
        ur={ur}
        sharePath={`/api/quran/goto?key=${encodeURIComponent(ayahKey)}`}
      />
    </div>
  );
}
