"use client";

import { useState, type ReactNode } from "react";
import { MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";

export type DuaFilterItem = {
  id: string;
  en: string;
  ur: string;
  note: string;
  keywords: string[];
  color: string;
  /** The group's hadith, already rendered on the server */
  children: ReactNode;
};

/**
 * Category tabs and a search box over the adhkar groups. The hadith themselves are rendered on the server
 * (from the source); this only decides which groups are visible.
 */
export function DuaFilter({ items }: { items: DuaFilterItem[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");

  const q = query.trim().toLowerCase();
  const visible = items.filter((item) => {
    if (category !== "all" && item.id !== category) return false;
    if (!q) return true;
    const haystack = [item.en, item.ur, item.note, ...item.keywords].join(" ").toLowerCase();
    return haystack.includes(q);
  });

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="neu-inset flex min-h-12 min-w-0 flex-1 items-center gap-2 px-4 sm:max-w-sm">
          <MagnifyingGlassIcon size={18} className="shrink-0 text-muted" aria-hidden />
          <label htmlFor="adhkar-search" className="sr-only">
            Search the adhkar
          </label>
          <input
            id="adhkar-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search: morning, after prayer, witr…"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-muted hover:text-text"
            >
              <XIcon size={14} weight="bold" aria-hidden />
            </button>
          )}
        </div>

        <div role="radiogroup" aria-label="Category" className="flex flex-wrap gap-2">
          {[{ id: "all", en: "All" }, ...items].map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={category === c.id}
              onClick={() => setCategory(c.id)}
              className={cn(
                "min-h-11 cursor-pointer rounded-full px-4 text-sm font-semibold",
                category === c.id ? "metal-gold" : "neu-raised-sm neu-press",
              )}
            >
              {c.en}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-8" aria-live="polite">
        {visible.length === 0 && (
          <p className="neu-inset p-6 text-sm text-muted">
            Nothing matches that. Try a word like &ldquo;morning&rdquo;, &ldquo;prayer&rdquo; or &ldquo;witr&rdquo;.
          </p>
        )}
        {visible.map((item) => (
          <article key={item.id} id={item.id} className="scroll-mt-24 overflow-hidden rounded-[var(--radius-card)]">
            <header className="px-5 py-3 text-white sm:px-7" style={{ background: item.color }}>
              <p className="font-display-tight text-xl font-semibold">
                {item.en}{" "}
                <span lang="ur" dir="rtl" className="urdu-text text-lg font-normal">
                  {item.ur}
                </span>
              </p>
              <p className="text-sm text-white/85">{item.note}</p>
            </header>
            <div className="grid gap-5 bg-[color-mix(in_oklab,var(--accent)_6%,transparent)] p-4 sm:p-6 lg:grid-cols-2 lg:items-start">
              {item.children}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
