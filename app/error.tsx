"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ArrowClockwiseIcon, HouseIcon, WarningCircleIcon } from "@phosphor-icons/react";

/** Calm runtime error boundary matching Deen o Ibadat's themes (Next.js 16.5 `retry` API). */
export default function GlobalRouteError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("[app error]", error);
  }, [error]);

  return (
    <main className="dawn-page grid min-h-svh place-items-center px-4 py-12">
      <section aria-labelledby="error-title" className="neu-raised grain bg-raised w-full max-w-lg p-7 text-center sm:p-10">
        <div className="relative z-[2]">
          <span className="neu-inset mx-auto grid h-14 w-14 place-items-center rounded-2xl text-accent">
            <WarningCircleIcon size={28} weight="duotone" aria-hidden />
          </span>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-accent">Temporary issue</p>
          <h1 id="error-title" className="font-display-tight mt-2 text-3xl font-semibold sm:text-4xl">
            Something went wrong
          </h1>
          <p lang="ur" dir="rtl" className="urdu-text mt-2 text-xl text-muted">
            کچھ رکاوٹ پیش آ گئی، دوبارہ کوشش کریں
          </p>
          <p className="mt-3 text-sm leading-6 text-muted">
            Your saved bookmarks, trackers, and profiles on this device are safe. Please try loading this page again.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => retry()}
              className="metal-gold inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-5 text-sm font-semibold"
            >
              <ArrowClockwiseIcon size={16} weight="bold" aria-hidden />
              Try again
            </button>
            <Link
              href="/dashboard"
              className="neu-raised-sm neu-press inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold"
            >
              <HouseIcon size={16} aria-hidden />
              Go to Home
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
