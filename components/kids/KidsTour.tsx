"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { ArrowLeftIcon, ArrowRightIcon, XIcon } from "@phosphor-icons/react";
import { Siraj } from "./Siraj";
import { cn } from "@/lib/cn";

/**
 * A guided tour for children: Siraj the Lantern points at one thing at a time, in English and Urdu.
 * Targets are marked with data-tour="name"; a step whose target is missing is skipped, a step with no
 * target is shown in the middle of the screen. The rest of the page is dimmed and can't be clicked while
 * the tour is open. Esc, Skip or finishing closes it; the caller remembers that it was seen.
 */

export type TourStep = { target?: string; en: string; ur: string };

type Rect = { top: number; left: number; width: number; height: number };

const PAD = 8;
const GAP = 14;

function findTarget(name: string | undefined): HTMLElement | null {
  if (!name) return null;
  const el = document.querySelector<HTMLElement>(`[data-tour="${name}"]`);
  return el && el.getClientRects().length > 0 ? el : null;
}

export function KidsTour({
  steps,
  open,
  onShown,
  onClose,
}: {
  steps: TourStep[];
  open: boolean;
  /** Called once the tour is on screen: the caller remembers it as seen, so leaving halfway still counts */
  onShown?: () => void;
  onClose: () => void;
}) {
  const [shown, setShown] = useState<TourStep[] | null>(null);

  // Wait one frame after opening so the page has drawn its targets, then keep only the steps that can be
  // shown here (a target may be hidden, e.g. when no stage is left to do).
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      const available = steps.filter((step) => !step.target || findTarget(step.target));
      if (available.length === 0) onClose();
      else {
        setShown(available);
        onShown?.();
      }
    });
    return () => {
      cancelAnimationFrame(frame);
      setShown(null);
    };
  }, [open, steps, onShown, onClose]);

  if (!open || !shown) return null;
  return <TourOverlay shown={shown} onClose={onClose} />;
}

function TourOverlay({ shown, onClose }: { shown: TourStep[]; onClose: () => void }) {
  const [at, setAt] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const step = shown[at];
  const last = at === shown.length - 1;

  const measure = useCallback(() => {
    const el = findTarget(step?.target);
    if (!el) return setRect(null);
    const r = el.getBoundingClientRect();
    setRect({ top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 });
  }, [step]);

  // Bring the target into view, then follow it while the page scrolls or resizes.
  useLayoutEffect(() => {
    const el = findTarget(step?.target);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el?.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
    const frame = requestAnimationFrame(measure);
    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
    };
  }, [step, measure]);

  // Focus moves into the tour, and back to where it was when the tour closes.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    return () => before?.focus?.();
  }, []);
  useEffect(() => {
    primary.current?.focus({ preventScroll: true });
  }, [at]);

  if (!step) return null;

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key === "ArrowRight" && !last) setAt(at + 1);
    if (event.key === "ArrowLeft" && at > 0) setAt(at - 1);
    // Keep Tab inside the tour bubble.
    if (event.key === "Tab" && bubble.current) {
      const items = [...bubble.current.querySelectorAll<HTMLElement>("button")];
      const first = items[0];
      const end = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        end.focus();
      } else if (!event.shiftKey && document.activeElement === end) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  // The bubble goes below the target when the target is in the top half of the screen, above it otherwise.
  const vh = typeof window === "undefined" ? 800 : window.innerHeight;
  const vw = typeof window === "undefined" ? 400 : window.innerWidth;
  const width = Math.min(460, vw - 24);
  let bubbleStyle: CSSProperties;
  if (rect) {
    const below = rect.top + rect.height / 2 < vh / 2;
    const left = Math.min(Math.max(12, rect.left + rect.width / 2 - width / 2), vw - width - 12);
    bubbleStyle = below
      ? { top: Math.min(rect.top + rect.height + GAP, vh - 330), left, width }
      : { bottom: Math.min(vh - rect.top + GAP, vh - 330), left, width };
  } else {
    bubbleStyle = { top: "50%", left: "50%", width, transform: "translate(-50%, -50%)" };
  }

  return (
    <div
      className="fixed inset-0 z-[70]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kids-tour-text"
      onKeyDown={onKeyDown}
    >
      {/* Dims everything except the spotlight */}
      {rect ? (
        <div
          aria-hidden
          className="pointer-events-none fixed rounded-[24px] ring-4 ring-[#f5c451] motion-safe:transition-all motion-safe:duration-300"
          style={{ ...rect, boxShadow: "0 0 0 200vmax rgba(5, 8, 25, 0.74), 0 0 32px 6px rgba(245, 196, 81, 0.55)" }}
        />
      ) : (
        <div aria-hidden className="fixed inset-0 bg-[rgba(5,8,25,0.74)]" />
      )}

      <div
        ref={bubble}
        className="fixed overflow-hidden rounded-[30px] border-2 border-[#f5c451]/70 bg-[linear-gradient(160deg,#fffaf0_0%,#fff1d2_55%,#ffe7b8_100%)] p-5 shadow-[0_24px_60px_-12px_rgba(5,8,25,0.65),0_0_0_6px_rgba(245,196,81,0.18),inset_0_2px_0_rgba(255,255,255,0.9)] motion-safe:transition-all motion-safe:duration-300 sm:p-6"
        style={bubbleStyle}
      >
        {/* Soft lamp glow behind Siraj */}
        <div
          aria-hidden
          className="pointer-events-none absolute -left-10 -top-10 size-44 rounded-full bg-[radial-gradient(circle,rgba(245,196,81,0.45),transparent_70%)]"
        />
        <div className="relative flex items-start gap-4">
          <div className="grid size-16 shrink-0 place-items-center rounded-[22px] bg-[#0b1026] shadow-[inset_0_-4px_0_rgba(0,0,0,0.25),0_6px_16px_-4px_rgba(11,16,38,0.5)] sm:size-[4.5rem]">
            <Siraj gradientId="siraj-tour" className="kw-float w-10 sm:w-11" style={{ animationDuration: "3.2s" }} />
          </div>
          <div id="kids-tour-text" className="min-w-0 flex-1 pt-0.5">
            <p className="text-lg font-extrabold leading-snug text-[#0b1026] sm:text-xl">{step.en}</p>
            <p lang="ur" dir="rtl" className="urdu-text mt-2 text-xl leading-[2.1] text-[#3a2a6b] sm:text-2xl">
              {step.ur}
            </p>
          </div>
        </div>

        <div className="relative mt-5 flex items-center gap-2 border-t border-[#0b1026]/10 pt-4">
          {/* Where the child is in the tour */}
          <span className="flex items-center gap-1.5" aria-live="polite">
            <span className="sr-only">
              Step {at + 1} of {shown.length}
            </span>
            {shown.map((_, i) => (
              <span
                key={i}
                aria-hidden
                className={cn(
                  "h-2.5 rounded-full transition-all duration-300",
                  i === at ? "w-6 bg-[#f5a524]" : i < at ? "w-2.5 bg-[#f5a524]/60" : "w-2.5 bg-[#0b1026]/15",
                )}
              />
            ))}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto inline-flex min-h-12 items-center gap-1 rounded-full px-3 text-sm font-bold text-[#0b1026]/65 hover:bg-[#0b1026]/5"
          >
            <XIcon weight="bold" aria-hidden />
            Skip <span lang="ur" className="urdu-text font-normal">چھوڑیں</span>
          </button>
          {at > 0 && (
            <button
              type="button"
              onClick={() => setAt(at - 1)}
              aria-label="Back"
              className="clay clay-press grid min-h-12 min-w-12 place-items-center [--clay:#ffffff] [border-radius:16px]"
            >
              <ArrowLeftIcon weight="bold" aria-hidden />
            </button>
          )}
          <button
            ref={primary}
            type="button"
            onClick={() => (last ? onClose() : setAt(at + 1))}
            className="clay clay-press inline-flex min-h-12 items-center gap-1.5 px-5 text-base font-extrabold [--clay:#f5c451] [border-radius:16px]"
          >
            {last ? "Let's go" : "Next"}
            <span lang="ur" className="urdu-text font-normal">
              {last ? "چلیں" : "آگے"}
            </span>
            {!last && <ArrowRightIcon weight="bold" aria-hidden />}
          </button>
        </div>
      </div>
    </div>
  );
}
