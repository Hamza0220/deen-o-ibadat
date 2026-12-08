"use client";

import { useSyncExternalStore } from "react";
import { BookOpenIcon, DesktopIcon, MoonIcon, SunIcon } from "@phosphor-icons/react";
import { applyThemeChoice, readThemeChoice, THEME_KEY, type ThemeChoice } from "@/lib/theme";
import { cn } from "@/lib/cn";

// Tiny external store over localStorage, so React can hydrate with the
// server value ("system") and then switch to the saved one without a
// hydration mismatch. Also stays in sync across tabs.
const CHANGE_EVENT = "dio-theme-change";

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_KEY) onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

const getServerSnapshot = (): ThemeChoice => "light";

const OPTIONS: { value: ThemeChoice; label: string; Icon: typeof SunIcon }[] = [
  { value: "light", label: "Light", Icon: SunIcon },
  { value: "dark", label: "Dark", Icon: MoonIcon },
  { value: "sepia", label: "Sepia", Icon: BookOpenIcon },
  { value: "system", label: "Device", Icon: DesktopIcon },
];

/** Segmented theme control (Light, Dark, Sepia, Device). */
export function ThemeSwitcher({ compact = false, className }: { compact?: boolean; className?: string }) {
  const choice = useSyncExternalStore(subscribe, readThemeChoice, getServerSnapshot);

  function select(next: ThemeChoice) {
    applyThemeChoice(next);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  const options = OPTIONS.map(({ value, label, Icon }) => {
    const active = choice === value;
    return (
      <button
        key={value}
        type="button"
        role="radio"
        aria-checked={active}
        aria-label={compact ? label : undefined}
        title={label}
        onClick={() => select(value)}
        className={cn(
          "inline-flex min-h-10 min-w-10 cursor-pointer items-center justify-center gap-1.5 rounded-[0.65rem] px-2.5 text-xs font-semibold transition-all duration-200",
          active ? "neu-raised-sm text-accent" : "text-muted hover:text-text",
        )}
      >
        <Icon size={18} weight={active ? "regular" : "light"} aria-hidden />
        {!compact && <span>{label}</span>}
      </button>
    );
  });

  if (compact) {
    return (
      <div role="radiogroup" aria-label="Colour theme" className={cn("neu-inset inline-flex gap-1 p-1", className)}>
        {options}
      </div>
    );
  }

  // With labels it fits its card: four in a row when there is room, otherwise two by two.
  return (
    <div className={cn("@container w-full", className)}>
      <div role="radiogroup" aria-label="Colour theme" className="neu-inset grid grid-cols-2 gap-1 p-1 @sm:grid-cols-4">
        {options}
      </div>
    </div>
  );
}
