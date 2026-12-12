"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { adultKey } from "@/lib/profiles";

export const LAST_READ_KEY = "dio:v1:last-read";
export const LAST_READ_EVENT = "dio-last-read-change";

/**
 * Page navigation for the mushaf reader. The Quran reads right to left, so the
 * NEXT page is on the left: left arrow / swipe right goes forward.
 * Also remembers the last page read on this device.
 */
export function ReaderControls({
  layout,
  page,
  totalPages,
  children,
}: {
  layout: string;
  page: number;
  totalPages: number;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [jump, setJump] = useState(String(page));
  const touchStart = useRef<number | null>(null);
  const prevHref = page > 1 ? `/quran/${layout}/${page - 1}` : null;
  const nextHref = page < totalPages ? `/quran/${layout}/${page + 1}` : null;

  // Remember where the active reader stopped (device only, isolated per profile).
  useEffect(() => {
    try {
      localStorage.setItem(adultKey(LAST_READ_KEY), JSON.stringify({ layout, page, at: Date.now() }));
      window.dispatchEvent(new Event(LAST_READ_EVENT));
    } catch {
      // Storage blocked: reading still works.
    }
  }, [layout, page]);

  // Keyboard: Left = next page, Right = previous page (right-to-left book).
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (target?.closest?.("[data-word]")) return; // arrow keys move between words there
      if (event.key === "ArrowLeft" && nextHref) router.push(nextHref, { transitionTypes: ["nav-back"] });
      if (event.key === "ArrowRight" && prevHref) router.push(prevHref, { transitionTypes: ["nav-forward"] });
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [nextHref, prevHref, router]);

  function goTo(event: React.FormEvent) {
    event.preventDefault();
    const n = Number(jump);
    if (Number.isInteger(n) && n >= 1 && n <= totalPages) router.push(`/quran/${layout}/${n}`);
    else setJump(String(page));
  }

  return (
    <div
      onTouchStart={(e) => (touchStart.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchStart.current === null) return;
        const dx = e.changedTouches[0].clientX - touchStart.current;
        touchStart.current = null;
        if (Math.abs(dx) < 60) return;
        // Swipe right = next page (the page turns like a right-to-left book).
        if (dx > 0 && nextHref) router.push(nextHref, { transitionTypes: ["nav-back"] });
        if (dx < 0 && prevHref) router.push(prevHref, { transitionTypes: ["nav-forward"] });
      }}
    >
      {children}

      <nav
        aria-label="Pages"
        className="glass sticky bottom-[calc(6.4rem+env(safe-area-inset-bottom))] z-30 mt-6 flex items-center justify-between gap-2 rounded-full p-1.5 lg:static lg:rounded-[var(--radius-card)] lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none"
      >
        {nextHref ? (
          <Link
            href={nextHref}
            transitionTypes={["nav-back"]}
            className="neu-raised-sm neu-press inline-flex min-h-12 items-center gap-1.5 whitespace-nowrap px-3.5 text-sm font-semibold"
          >
            <CaretLeftIcon size={18} weight="bold" aria-hidden />
            <span className="sm:hidden">Next</span>
            <span className="hidden sm:inline">Next page</span>
          </Link>
        ) : (
          <span />
        )}

        <form onSubmit={goTo} className="flex items-center gap-1.5 whitespace-nowrap text-sm text-muted">
          <label htmlFor="page-jump" className="sr-only sm:not-sr-only">Page</label>
          <input
            id="page-jump"
            inputMode="numeric"
            value={jump}
            onChange={(e) => setJump(e.target.value.replace(/\D/g, "").slice(0, 3))}
            className="neu-inset h-11 w-16 text-center font-semibold text-text"
            aria-describedby="page-total"
          />
          <span id="page-total">of {totalPages}</span>
        </form>

        {prevHref ? (
          <Link
            href={prevHref}
            transitionTypes={["nav-forward"]}
            className="neu-raised-sm neu-press inline-flex min-h-12 items-center gap-1.5 whitespace-nowrap px-3.5 text-sm font-semibold"
          >
            <span className="sm:hidden">Prev</span>
            <span className="hidden sm:inline">Previous</span>
            <CaretRightIcon size={18} weight="bold" aria-hidden />
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}
