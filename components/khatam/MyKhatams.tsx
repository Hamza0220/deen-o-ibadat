"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowRightIcon, CrownSimpleIcon } from "@phosphor-icons/react";
import { readMyCircles, serverMyCircles, subscribeMyCircles } from "@/lib/khatam";

/** The khatams this device started or took a juz in, so they can be opened again without the link. */
export function MyKhatams() {
  const circles = useSyncExternalStore(subscribeMyCircles, readMyCircles, serverMyCircles);
  if (!circles) return <div className="neu-raised h-24 motion-safe:animate-pulse" aria-label="Loading" />;
  if (circles.length === 0) {
    return (
      <p className="neu-inset p-5 text-sm text-muted">
        Khatams you start, or take a juz in, appear here on this device.
      </p>
    );
  }
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {circles.map((c) => {
        const held = Object.keys(c.juz).map(Number).sort((a, b) => a - b);
        return (
          <li key={c.id}>
            <Link href={`/khatam/${c.id}`} className="neu-raised neu-press flex min-h-20 items-center gap-3 p-4">
              <span className="min-w-0 flex-1">
                <span className="block font-semibold [overflow-wrap:anywhere]">{c.title}</span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-muted">
                  {c.admin && (
                    <span className="inline-flex items-center gap-1">
                      <CrownSimpleIcon size={14} weight="fill" aria-hidden /> You started it
                    </span>
                  )}
                  {held.length > 0 && <span>Your juz: {held.join(", ")}</span>}
                </span>
              </span>
              <ArrowRightIcon size={18} className="shrink-0 text-accent" aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
