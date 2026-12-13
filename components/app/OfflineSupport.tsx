"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { WifiSlashIcon, XIcon } from "@phosphor-icons/react";
import { QURAN_PACK_EVENT } from "@/lib/quran/offline-client";

const OFFLINE_READY_EVENT = "dio-offline-ready";
let offlineEpoch = 0;
let swOfflineReady = false;

function markOfflineReady() {
  if (swOfflineReady) return;
  swOfflineReady = true;
  window.dispatchEvent(new Event(OFFLINE_READY_EVENT));
}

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

function subscribeOfflineReady(onChange: () => void): () => void {
  window.addEventListener(OFFLINE_READY_EVENT, onChange);
  return () => window.removeEventListener(OFFLINE_READY_EVENT, onChange);
}

/** True once the offline Service Worker has cached the core app shell and pages on this device. */
export function useOfflineReady(): boolean {
  return useSyncExternalStore(subscribeOfflineReady, () => swOfflineReady, () => false);
}

function collectLoadedClientAssets(): { pageUrl: string; staticUrls: string[]; fontUrls: string[] } {
  const staticSet = new Set<string>();
  const fontSet = new Set<string>();
  const origin = window.location.origin;

  const consider = (raw: string | null | undefined) => {
    if (!raw) return;
    try {
      const parsed = new URL(raw, origin);
      if (parsed.origin === origin) {
        if (
          parsed.pathname.startsWith("/_next/static/") ||
          parsed.pathname.startsWith("/icon/") ||
          parsed.pathname.startsWith("/audio/") ||
          parsed.pathname === "/manifest.webmanifest"
        ) {
          staticSet.add(parsed.toString());
        }
      } else if (parsed.origin === "https://verses.quran.foundation") {
        fontSet.add(parsed.toString());
      }
    } catch {
      // Ignore malformed URLs.
    }
  };

  for (const script of Array.from(document.scripts)) consider(script.src);
  for (const link of Array.from(document.querySelectorAll<HTMLLinkElement>("link[href]"))) consider(link.href);
  if (typeof performance !== "undefined" && typeof performance.getEntriesByType === "function") {
    for (const entry of performance.getEntriesByType("resource")) {
      consider(entry.name);
    }
  }

  return {
    pageUrl: `${origin}${window.location.pathname}${window.location.search}`,
    staticUrls: Array.from(staticSet),
    fontUrls: Array.from(fontSet),
  };
}

/**
 * Registers the offline Service Worker, seeds any assets loaded before the SW
 * claimed the tab, handles instant offline link navigation, and displays a calm
 * offline status bar whenever the device loses internet connectivity.
 */
export function OfflineSupport() {
  const snap = useSyncExternalStore(subscribeOnline, getSnapshot, getServerSnapshot);
  const [onlineFlag, epochStr] = snap.split(":");
  const online = onlineFlag === "1";
  const epoch = Number(epochStr);
  const [dismissedEpoch, setDismissedEpoch] = useState(-1);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    // Check if v3 caches are already populated from an earlier session.
    if ("caches" in window) {
      void Promise.all([caches.has("dio-static-v3"), caches.has("dio-pages-v3")])
        .then(([hasStatic, hasPages]) => {
          if (hasStatic && hasPages) markOfflineReady();
        })
        .catch(() => undefined);
    }

    const onSwMessage = (event: MessageEvent) => {
      if (!event.data || typeof event.data !== "object") return;
      if (event.data.type === "OFFLINE_READY") {
        markOfflineReady();
      } else if (event.data.type === "QURAN_OFFLINE_READY") {
        markOfflineReady();
        window.dispatchEvent(new Event(QURAN_PACK_EVENT));
      }
    };
    navigator.serviceWorker.addEventListener("message", onSwMessage);

    // Saving the app for offline use happens only after the page has loaded and the device is idle, in small
    // steps, so it never makes scrolling or tapping feel slow (and it is skipped on Data Saver / slow networks).
    let warmTimer: number | undefined;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } })
      .connection;
    const slowNetwork = Boolean(connection?.saveData) || /(^|-)2g$/.test(connection?.effectiveType ?? "");

    const postWarm = () => {
      void navigator.serviceWorker.ready
        .then((reg) => {
          reg.active?.postMessage({
            type: "WARM_CLIENT_ASSETS",
            ...collectLoadedClientAssets(),
          });
        })
        .catch(() => undefined);
    };

    const sendClientWarm = () => {
      if (slowNetwork || !navigator.onLine || warmTimer !== undefined) return;
      const schedule = () => {
        warmTimer = window.setTimeout(() => {
          const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
          if (typeof w.requestIdleCallback === "function") w.requestIdleCallback(postWarm, { timeout: 8000 });
          else postWarm();
        }, 6000);
      };
      if (document.readyState === "complete") schedule();
      else window.addEventListener("load", schedule, { once: true });
    };

    if (process.env.NODE_ENV === "production") {
      void navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .then((reg) => {
          void reg.update().catch(() => undefined);
          sendClientWarm();
        })
        .catch(() => undefined);
    }

    navigator.serviceWorker.addEventListener("controllerchange", sendClientWarm);

    return () => {
      if (warmTimer !== undefined) window.clearTimeout(warmTimer);
      navigator.serviceWorker.removeEventListener("message", onSwMessage);
      navigator.serviceWorker.removeEventListener("controllerchange", sendClientWarm);
    };
  }, []);

  // When offline, route plain internal link clicks straight through browser document navigation
  // so pages load immediately from the Service Worker cache without waiting on RSC fetches.
  useEffect(() => {
    const onOfflineClick = (event: MouseEvent) => {
      if (navigator.onLine) return;
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const target = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(target instanceof HTMLAnchorElement)) return;
      if (target.target && target.target !== "_self") return;
      if (target.hasAttribute("download")) return;

      let dest: URL;
      try {
        dest = new URL(target.href, window.location.origin);
      } catch {
        return;
      }
      if (dest.origin !== window.location.origin) return;
      if (dest.pathname === window.location.pathname && dest.search === window.location.search) return;

      event.preventDefault();
      event.stopPropagation();
      window.location.assign(dest.toString());
    };

    document.addEventListener("click", onOfflineClick, true);
    return () => document.removeEventListener("click", onOfflineClick, true);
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
