"use client";

import { useSyncExternalStore } from "react";
import { applyTranslation, readTranslation, TRANSLATION_KEY, type TranslationLang } from "@/lib/theme";
import { cn } from "@/lib/cn";

const CHANGE_EVENT = "dio-translation-change";

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === TRANSLATION_KEY) onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

const getServerSnapshot = (): TranslationLang => "ur";

const OPTIONS: { value: TranslationLang; label: string; lang: string }[] = [
  { value: "ur", label: "اردو", lang: "ur" },
  { value: "en", label: "English", lang: "en" },
];

/** Urdu (default) or English translation, everywhere in the app. Saved on this device. */
export function TranslationToggle({ className }: { className?: string }) {
  const current = useSyncExternalStore(subscribe, readTranslation, getServerSnapshot);

  function select(next: TranslationLang) {
    applyTranslation(next);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  return (
    <div role="radiogroup" aria-label="Translation language" className={cn("neu-inset flex gap-1 p-1", className)}>
      {OPTIONS.map(({ value, label, lang }) => (
        <button
          key={value}
          type="button"
          role="radio"
          lang={lang}
          aria-checked={current === value}
          onClick={() => select(value)}
          className={cn(
            "min-h-11 cursor-pointer rounded-[0.65rem] px-4 text-sm font-semibold transition-colors duration-200",
            value === "ur" && "urdu-text text-base leading-none",
            current === value ? "neu-raised-sm text-accent" : "text-muted hover:text-text",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
