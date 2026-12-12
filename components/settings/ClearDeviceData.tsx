"use client";

import { useState } from "react";
import { TrashIcon } from "@phosphor-icons/react";

/** Every key the App saves in this browser starts with this prefix (dio:v1:*, dio:ask:*, dio:iftar:*). */
const PREFIX = "dio:";

/**
 * "Delete my data" for everything kept on this device: settings, bookmarks,
 * last read, tasbeeh, khatam, fasts, prayer place, family profiles and Noor World progress. Asks once before deleting,
 * then reloads so every screen starts fresh. Data on our servers is deleted on
 * request (see the Privacy Policy).
 */
export function ClearDeviceData() {
  const [step, setStep] = useState<"idle" | "confirm" | "done">("idle");

  function clearAll() {
    // Collect first, then remove: removing while iterating shifts the indexes.
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key?.startsWith(PREFIX)) keys.push(key);
    }
    keys.forEach((key) => window.localStorage.removeItem(key));
    if ("caches" in window) {
      void caches
        .keys()
        .then((names) => Promise.all(names.filter((n) => n.startsWith("dio-")).map((n) => caches.delete(n))))
        .catch(() => undefined);
    }
    setStep("done");
    window.setTimeout(() => window.location.reload(), 900);
  }

  if (step === "done") {
    return (
      <p role="status" className="mt-4 text-sm font-semibold text-accent">
        Cleared. Reloading…
      </p>
    );
  }

  if (step === "confirm") {
    return (
      <div role="alertdialog" aria-labelledby="clear-confirm" className="neu-inset mt-4 p-4">
        <p id="clear-confirm" className="text-sm leading-6">
          This deletes your settings, bookmarks, last read page, tasbeeh counts, khatam and fasts record, prayer place,
          family profiles and the children&apos;s Noor World progress from this device. It cannot be undone.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={clearAll}
            className="neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-2 border border-danger/40 px-4 text-sm font-bold text-danger"
          >
            <TrashIcon size={16} weight="bold" aria-hidden />
            Yes, clear everything
          </button>
          <button
            type="button"
            onClick={() => setStep("idle")}
            autoFocus
            className="neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center px-4 text-sm font-semibold"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setStep("confirm")}
      className="neu-raised-sm neu-press mt-4 inline-flex min-h-11 cursor-pointer items-center gap-2 px-4 text-sm font-semibold text-danger"
    >
      <TrashIcon size={16} aria-hidden />
      Clear my data on this device
    </button>
  );
}
