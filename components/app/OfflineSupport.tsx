"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { WifiSlashIcon, XIcon } from "@phosphor-icons/react";

let offlineEpoch = 0;

function subscribeOnline(onChange: () => void): () => void {
  const handleOffline = () => {
    offlineEpoch += 1;
    onChange();
  };
  const handleOnline = () => onChange();
  window.addEventListener("offline", handleOffline);
  window.addEventListener("online", handleOnline);
  return () => {
    window.removeEventListener("offline", handleOffline);
    window.removeEventListener("online", handleOnline);
  };
}

const getSnapshot = (): string => `${navigator.onLine ? "1" : "0"}:${offlineEpoch}`;
const getServerSnapshot = (): string => "1:0";

/**
 * Registers the offline Service Worker in production and displays a calm
 * offline status bar whenever the device loses its internet connection.
 */
export function OfflineSupport() {
  const snap = useSyncExternalStore(subscribeOnline, getSnapshot, getServerSnapshot);
  const [onlineFlag, epochStr] = snap.split(":");
  const online = onlineFlag === "1";
  const epoch = Number(epochStr);
  const [dismissedEpoch, setDismissedEpoch] = useState(-1);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
    }
  }, []);

  if (online || dismissedEpoch === epoch) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-0 z-[65] border-b border-line bg-[var(--surface)]/95 px-4 py-2 text-xs backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
        <p className="flex min-w-0 items-center gap-2 font-semibold text-text">
          <WifiSlashIcon size={16} weight="bold" className="shrink-0 text-accent" aria-hidden />
          <span data-tr-lang="en">You are offline — showing what was saved on this device.</span>
          <span data-tr-lang="ur" lang="ur" dir="rtl" className="urdu-text text-sm font-normal">
            آپ آف لائن ہیں — اس ڈیوائس پر محفوظ صفحات دکھائے جا رہے ہیں۔
          </span>
        </p>
        <button
          type="button"
          onClick={() => setDismissedEpoch(epoch)}
          aria-label="Dismiss offline notice"
          className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full text-muted hover:text-text"
        >
          <XIcon size={14} weight="bold" aria-hidden />
        </button>
      </div>
    </div>
  );
}
