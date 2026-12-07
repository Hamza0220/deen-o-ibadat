"use client";

import { useId, useState } from "react";
import { CheckIcon, MagnifyingGlassIcon, PlusIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { QafPassageCard, type QafSource } from "./QafPassageCard";

type Scope = "all" | "tafsir" | "hadith";

const SCOPES: { value: Scope; label: string }[] = [
  { value: "all", label: "All books" },
  { value: "tafsir", label: "Tafsir" },
  { value: "hadith", label: "Hadith" },
];

/**
 * Searches the Qaf classical library through our server route (the key stays
 * on the server). Shows each passage unaltered with its book and page.
 *
 * - "browse": anyone can read passages.
 * - "pick": a teacher attaches up to `maxPick` passages to an answer.
 *
 * No <form> element on purpose: the picker sits inside the teacher's answer
 * form, and a nested form would submit the outer one.
 */
export function LibrarySearch({
  mode = "browse",
  picked = [],
  onToggle,
  maxPick = 3,
  className,
}: {
  mode?: "browse" | "pick";
  picked?: QafSource[];
  onToggle?: (source: QafSource) => void;
  maxPick?: number;
  className?: string;
}) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<Scope>("all");
  const [results, setResults] = useState<QafSource[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function search() {
    if (busy) return;
    const q = query.trim();
    if (q.length < 2) {
      setError("Type at least two letters to search.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/qaf/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q, scope }),
      });
      const data = (await response.json().catch(() => ({}))) as { results?: QafSource[]; error?: string };
      if (!response.ok) throw new Error(data.error ?? "The library search failed. Please try again.");
      setResults(data.results ?? []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The library search failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const pickedIds = new Set(picked.map((p) => p.id));
  const full = picked.length >= maxPick;

  return (
    <div className={cn("min-w-0", className)}>
      <div role="search" aria-label="Search the classical library" className="space-y-3">
        <label htmlFor={`${id}-q`} className="block text-sm font-semibold">
          {mode === "pick" ? "Find a classical source" : "Search the classical books"}
        </label>
        <div className="flex gap-2">
          <input
            id={`${id}-q`}
            type="search"
            dir="auto"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void search();
              }
            }}
            maxLength={300}
            placeholder="e.g. الصبر عند المصيبة or patience in hardship"
            aria-describedby={`${id}-hint`}
            className="min-h-12 w-full min-w-0 neu-inset px-3.5 text-base placeholder:text-muted/75 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
          />
          <button
            type="button"
            onClick={() => void search()}
            disabled={busy}
            aria-label="Search"
            className="metal-gold inline-flex min-h-12 min-w-12 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-control)] px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text)] disabled:cursor-wait disabled:opacity-60"
          >
            <MagnifyingGlassIcon size={20} weight="bold" aria-hidden />
          </button>
        </div>
        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">Which books</legend>
          {SCOPES.map((s) => (
            <label
              key={s.value}
              className={cn(
                "inline-flex min-h-11 cursor-pointer items-center px-4 text-sm font-semibold",
                scope === s.value ? "neu-inset text-accent" : "neu-raised-sm neu-press",
              )}
            >
              <input
                type="radio"
                name={`${id}-scope`}
                value={s.value}
                checked={scope === s.value}
                onChange={() => setScope(s.value)}
                className="sr-only"
              />
              {s.label}
            </label>
          ))}
        </fieldset>
        <p id={`${id}-hint`} className="text-xs leading-5 text-muted">
          Arabic words match best. Results are passages from more than 8,000 classical books, shown in their original
          Arabic as printed. Ask a teacher what a passage means for you.
        </p>
      </div>

      <div aria-live="polite" className="mt-4">
        {busy && (
          <div className="grid gap-3" aria-label="Searching">
            <div className="neu-inset h-28 motion-safe:animate-pulse" />
            <div className="neu-inset h-28 motion-safe:animate-pulse" />
          </div>
        )}
        {!busy && error && <p className="neu-inset p-4 text-sm font-medium text-danger">{error}</p>}
        {!busy && !error && results?.length === 0 && (
          <p className="neu-inset p-4 text-sm text-muted">No passages found. Try other words, or Arabic.</p>
        )}
        {!busy && !error && results && results.length > 0 && (
          <div className="grid gap-3">
            <p className="text-sm text-muted">
              {results.length} passage{results.length === 1 ? "" : "s"} found
              {mode === "pick" ? ` · ${picked.length}/${maxPick} attached` : ""}
            </p>
            {results.map((source) => {
              const isPicked = pickedIds.has(source.id);
              return (
                <QafPassageCard
                  key={source.id}
                  source={source}
                  action={
                    mode === "pick" && onToggle ? (
                      <button
                        type="button"
                        onClick={() => onToggle(source)}
                        disabled={!isPicked && full}
                        aria-pressed={isPicked}
                        className={cn(
                          "inline-flex min-h-11 cursor-pointer items-center gap-1.5 px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50",
                          isPicked ? "neu-inset text-accent" : "neu-raised-sm neu-press",
                        )}
                      >
                        {isPicked ? <CheckIcon size={16} weight="bold" aria-hidden /> : <PlusIcon size={16} weight="bold" aria-hidden />}
                        {isPicked ? "Attached" : "Attach"}
                      </button>
                    ) : undefined
                  }
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
