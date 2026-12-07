"use client";

import { useSyncExternalStore } from "react";
import { readHijriOffset, saveHijriOffset, subscribeHijriOffset, type HijriOffset } from "@/lib/hijri";
import { cn } from "@/lib/cn";

const OPTIONS: { value: HijriOffset; en: string; ur: string }[] = [
  { value: -1, en: "One day behind", ur: "ایک دن پیچھے" },
  { value: 0, en: "As calculated", ur: "حساب کے مطابق" },
  { value: 1, en: "One day ahead", ur: "ایک دن آگے" },
];

/** The reader's shift for Islamic dates (saved on this device). Server render assumes no shift. */
export function useHijriOffset(): HijriOffset {
  return useSyncExternalStore(subscribeHijriOffset, readHijriOffset, () => 0 as HijriOffset);
}

/**
 * Lets the reader match the calendar to the moon sighting where they live.
 * Pakistan often starts a month a day after the calculated date.
 */
export function HijriOffsetControl({ className }: { className?: string }) {
  const offset = useHijriOffset();
  return (
    <div role="group" aria-label="Match Islamic dates to your local moon sighting" className={cn("flex flex-wrap gap-2", className)}>
      {OPTIONS.map((option) => {
        const active = option.value === offset;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => saveHijriOffset(option.value)}
            className={cn(
              "neu-press inline-flex min-h-11 cursor-pointer flex-col items-start justify-center px-4 py-1.5 text-left transition-colors duration-200",
              active ? "neu-inset text-accent" : "neu-raised-sm text-muted hover:text-text",
            )}
          >
            <span className="text-sm font-semibold">{option.en}</span>
            <span lang="ur" dir="rtl" className="urdu-text text-xs leading-6">
              {option.ur}
            </span>
          </button>
        );
      })}
    </div>
  );
}
