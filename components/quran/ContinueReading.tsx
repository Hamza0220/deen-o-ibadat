"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { BookmarkSimpleIcon } from "@phosphor-icons/react";
import { getMushafConfig } from "@/lib/quran/mushaf-config";
import { adultKey, subscribeProfiles } from "@/lib/profiles";
import { LAST_READ_EVENT, LAST_READ_KEY } from "./ReaderControls";

type LastRead = { layout: string; page: number };

function read(): string | null {
  try {
    return localStorage.getItem(adultKey(LAST_READ_KEY));
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (!e.key || e.key.startsWith(LAST_READ_KEY)) onChange();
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

/** "Continue where you stopped" card, from the last page read on this device. */
export function ContinueReading() {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  let last: LastRead | null = null;
  try {
    last = raw ? (JSON.parse(raw) as LastRead) : null;
  } catch {
    last = null;
  }
  const config = last ? getMushafConfig(last.layout) : undefined;
  if (!last || !config) return null;

  return (
    <Link
      href={`/quran/${config.key}/${last.page}`}
      className="metal-gold mb-6 flex items-center gap-3 rounded-[var(--radius-card)] px-5 py-4"
    >
      <BookmarkSimpleIcon size={22} weight="fill" aria-hidden />
      <span className="flex-1">
        <span className="block font-semibold">Continue reading</span>
        <span className="block text-sm opacity-80">
          {config.name}, page {last.page}
        </span>
      </span>
    </Link>
  );
}
