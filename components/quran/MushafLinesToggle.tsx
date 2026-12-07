"use client";

import { useSyncExternalStore } from "react";
import { RowsIcon } from "@phosphor-icons/react";
import { applyMushafLines, MUSHAF_LINES_KEY, readMushafLines } from "@/lib/theme";
import { cn } from "@/lib/cn";

const CHANGE_EVENT = "dio-mushaf-lines-change";

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === MUSHAF_LINES_KEY) onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** Server render assumes the default (on); the real value is read after hydration. */
const getServerSnapshot = () => true;

/**
 * Switch for the ruled lines under each mushaf line. Saved on this device.
 * `compact` shows only the icon (reader header); the full version has a label.
 */
export function MushafLinesToggle({ compact = false, className }: { compact?: boolean; className?: string }) {
  const on = useSyncExternalStore(subscribe, readMushafLines, getServerSnapshot);

  function toggle() {
    applyMushafLines(!on);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Ruled lines"
      title={on ? "Hide ruled lines" : "Show ruled lines"}
      onClick={toggle}
      className={cn(
        "neu-press inline-flex min-h-11 cursor-pointer items-center gap-2 px-3 text-sm font-semibold transition-colors duration-200",
        on ? "neu-inset text-accent" : "neu-raised-sm text-muted hover:text-text",
        className,
      )}
    >
      <RowsIcon size={18} weight={on ? "fill" : "regular"} aria-hidden />
      {!compact && <span>{on ? "Ruled lines on" : "Ruled lines off"}</span>}
    </button>
  );
}
