"use client";

import { useSyncExternalStore } from "react";
import { applyTextSize, readTextSize, TEXT_SIZE_KEY, type TextSize } from "@/lib/theme";
import { cn } from "@/lib/cn";

const CHANGE_EVENT = "dio-text-size-change";

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === TEXT_SIZE_KEY) onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

const getServerSnapshot = (): TextSize => "normal";

const OPTIONS: { value: TextSize; label: string; sample: string }[] = [
  { value: "small", label: "Small", sample: "text-sm" },
  { value: "normal", label: "Normal", sample: "text-base" },
  { value: "large", label: "Large", sample: "text-lg" },
  { value: "xlarge", label: "Extra large", sample: "text-xl" },
];

/** Text size control; applies to the whole app and is remembered on this device. */
export function TextSizeSwitcher({ className }: { className?: string }) {
  const size = useSyncExternalStore(subscribe, readTextSize, getServerSnapshot);

  function select(next: TextSize) {
    applyTextSize(next);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  return (
    <div role="radiogroup" aria-label="Text size" className={cn("neu-inset grid grid-cols-4 gap-1 p-1", className)}>
      {OPTIONS.map(({ value, label, sample }) => {
        const active = size === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={label}
            title={label}
            onClick={() => select(value)}
            className={cn(
              "flex min-h-12 cursor-pointer items-center justify-center rounded-[0.65rem] font-semibold transition-all duration-200",
              sample,
              active ? "neu-raised-sm text-accent" : "text-muted hover:text-text",
            )}
          >
            Aa
          </button>
        );
      })}
    </div>
  );
}
