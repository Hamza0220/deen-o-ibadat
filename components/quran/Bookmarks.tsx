"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { BookmarkSimpleIcon, TrashIcon } from "@phosphor-icons/react";
import { getMushafConfig } from "@/lib/quran/mushaf-config";
import { cn } from "@/lib/cn";

/** Saved mushaf pages, on this device only. */

const KEY = "dio:v1:bookmarks";
const EVENT = "dio-bookmarks-change";
const MAX = 200;

type Bookmark = { layout: string; page: number; label: string; at: number };

function readRaw(): string {
  try {
    return window.localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function parse(raw: string): Bookmark[] {
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter(
      (b): b is Bookmark =>
        !!b &&
        typeof b.layout === "string" &&
        Number.isInteger(b.page) &&
        b.page > 0 &&
        typeof b.label === "string" &&
        typeof b.at === "number",
    );
  } catch {
    return [];
  }
}

function write(list: Bookmark[]): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
    window.dispatchEvent(new Event(EVENT));
    return true;
  } catch {
    return false;
  }
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => e.key === KEY && onChange();
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function useBookmarks(): Bookmark[] | null {
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  return raw === null ? null : parse(raw);
}

const same = (b: Bookmark, layout: string, page: number) => b.layout === layout && b.page === page;

/** Bookmark toggle for the page being read. */
export function BookmarkButton({ layout, page, label }: { layout: string; page: number; label: string }) {
  const list = useBookmarks();
  const saved = !!list?.some((b) => same(b, layout, page));

  function toggle() {
    const current = parse(readRaw());
    write(
      saved
        ? current.filter((b) => !same(b, layout, page))
        : [{ layout, page, label, at: Date.now() }, ...current.filter((b) => !same(b, layout, page))],
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={list === null}
      aria-pressed={saved}
      aria-label={saved ? `Remove bookmark for page ${page}` : `Bookmark page ${page}`}
      title={saved ? "Remove bookmark" : "Bookmark this page"}
      className={cn(
        "neu-raised-sm neu-press grid h-11 w-11 cursor-pointer place-items-center rounded-full",
        saved ? "text-accent" : "text-muted",
      )}
    >
      <BookmarkSimpleIcon size={20} weight={saved ? "fill" : "regular"} aria-hidden />
    </button>
  );
}

/** All bookmarks, newest first, with a remove button each. Hidden when there are none. */
export function BookmarksList({ className }: { className?: string }) {
  const list = useBookmarks();
  if (!list || list.length === 0) return null;

  return (
    <section aria-labelledby="bookmarks-title" className={cn("neu-raised p-5", className)}>
      <h2 id="bookmarks-title" className="flex items-center gap-2 font-semibold">
        <BookmarkSimpleIcon size={18} weight="fill" className="text-accent" aria-hidden />
        <span data-tr-lang="ur" lang="ur" className="urdu-text">
          محفوظ صفحات
        </span>
        <span data-tr-lang="en">Bookmarks</span>
        <span className="text-sm font-normal text-muted">({list.length})</span>
      </h2>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {list.map((b) => {
          const config = getMushafConfig(b.layout);
          if (!config) return null;
          return (
            <li key={`${b.layout}-${b.page}`} className="neu-inset flex items-center gap-2 rounded-xl p-1.5 ps-4">
              <Link href={`/quran/${config.key}/${b.page}`} className="min-h-11 min-w-0 flex-1 py-1.5">
                <span className="block truncate font-semibold">{b.label || `Page ${b.page}`}</span>
                <span className="block truncate text-xs text-muted">
                  Page {b.page} · {config.name}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => write(parse(readRaw()).filter((x) => !same(x, b.layout, b.page)))}
                aria-label={`Remove bookmark: ${b.label || `page ${b.page}`}`}
                className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full text-muted hover:text-danger"
              >
                <TrashIcon size={18} aria-hidden />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
