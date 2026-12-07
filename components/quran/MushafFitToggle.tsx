"use client";

import { useSyncExternalStore } from "react";
import { ArrowsInSimpleIcon, MagnifyingGlassPlusIcon } from "@phosphor-icons/react";
import { applyMushafFit, MUSHAF_FIT_KEY, readMushafFit } from "@/lib/theme";
import { cn } from "@/lib/cn";

const CHANGE_EVENT = "dio-mushaf-fit-change";

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === MUSHAF_FIT_KEY) onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** Server render assumes the default (whole page fits the screen). */
const getServerSnapshot = () => true;

/**
 * "Fit page" shows every line of the page on one screen (smaller text).
 * "Zoom" uses the full width with bigger text, and the page scrolls.
 */
export function MushafFitToggle({ className }: { className?: string }) {
  const fit = useSyncExternalStore(subscribe, readMushafFit, getServerSnapshot);

  function toggle() {
    applyMushafFit(!fit);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  const label = fit ? "Zoom in (bigger text, page scrolls)" : "Fit whole page on screen";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={cn(
        "neu-raised-sm neu-press inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center px-3 text-accent",
        className,
      )}
    >
      {fit ? <MagnifyingGlassPlusIcon size={18} weight="bold" aria-hidden /> : <ArrowsInSimpleIcon size={18} weight="bold" aria-hidden />}
    </button>
  );
}
