"use client";

import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { MicrophoneStageIcon } from "@phosphor-icons/react";
import type { Reciter } from "@/lib/quran/recitation";
import { cn } from "@/lib/cn";

/**
 * The reciter the reader chose, saved on this device (dio:v1:reciter) and shared by every player in the app
 * (mushaf page, Tonight). All recitations are human voices from Quran Foundation, never text-to-speech.
 */

const KEY = "dio:v1:reciter";
const CHANGE_EVENT = "dio-reciter-change";

function readReciter(): number | null {
  try {
    const n = Number(window.localStorage.getItem(KEY));
    return Number.isInteger(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

function subscribeReciter(onChange: () => void) {
  const onStorage = (event: StorageEvent) => event.key === KEY && onChange();
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function saveReciter(id: number) {
  try {
    window.localStorage.setItem(KEY, String(id));
  } catch {
    // Storage blocked: the choice lasts while the page is open only.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** "Mishari Rashid al-`Afasy" → "Mishari Rashid al-‘Afasy", plus the style when a reciter has two. */
export function reciterLabel(reciter: Reciter): string {
  const name = reciter.name.replace(/`/g, "‘");
  return reciter.style ? `${name} (${reciter.style})` : name;
}

/**
 * The recitation to play: the server's (default reciter) at once, or the chosen reciter's from
 * /api/quran/recitation. `items` is null while a chosen reciter loads.
 */
export function useChosenRecitation<T>({
  defaultId,
  defaultItems,
  query,
  field,
}: {
  defaultId: number;
  defaultItems: T[];
  /** e.g. "from=1:1&to=1:7" or "juz=1" */
  query: string;
  field: "ayat" | "tracks";
}) {
  const chosen = useSyncExternalStore(subscribeReciter, readReciter, () => null);
  const id = chosen ?? defaultId;
  const [loaded, setLoaded] = useState<{ id: number; query: string; items: T[] | null } | null>(null);

  useEffect(() => {
    if (id === defaultId) return;
    let live = true;
    fetch(`/api/quran/recitation?reciter=${id}&${query}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: Record<string, T[]>) => live && setLoaded({ id, query, items: data[field] ?? [] }))
      .catch(() => live && setLoaded({ id, query, items: null }));
    return () => {
      live = false;
    };
  }, [id, defaultId, query, field]);

  if (id === defaultId) return { id, items: defaultItems, loading: false, failed: false };
  const ready = loaded?.id === id && loaded.query === query;
  return {
    id,
    items: ready && loaded.items ? loaded.items : null,
    loading: !ready,
    failed: ready && loaded.items === null,
  };
}

/** A labelled list of reciters; the choice is remembered on this device. */
export function ReciterPicker({ reciters, value, className }: { reciters: Reciter[]; value: number; className?: string }) {
  const id = useId();
  if (reciters.length < 2) return null;
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <label htmlFor={id} className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-muted">
        <MicrophoneStageIcon size={16} weight="duotone" className="text-accent" aria-hidden />
        Reciter
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => saveReciter(Number(e.target.value))}
        className="neu-inset min-h-11 w-full min-w-0 cursor-pointer rounded-[var(--radius-control)] bg-transparent px-3 text-sm font-semibold text-text outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        {reciters.map((r) => (
          <option key={r.id} value={r.id}>
            {reciterLabel(r)}
          </option>
        ))}
      </select>
    </div>
  );
}
