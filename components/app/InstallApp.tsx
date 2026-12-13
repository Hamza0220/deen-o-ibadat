"use client";

import { useSyncExternalStore } from "react";
import { CheckCircleIcon, DeviceMobileIcon, DownloadSimpleIcon, ExportIcon } from "@phosphor-icons/react";
import { useOfflineReady } from "@/components/app/OfflineSupport";
import { OfflineQuranCard } from "@/components/quran/OfflineQuranCard";
import { READY_EVENT } from "@/lib/install";
import { cn } from "@/lib/cn";

/** The browser's install prompt (Chrome, Edge, Samsung Internet). Not in TypeScript's DOM types yet. */
type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

declare global {
  interface Window {
    __dioInstall?: InstallPromptEvent | null;
  }
}

type InstallState = "server" | "installed" | "prompt" | "ios" | "manual";

function subscribe(onChange: () => void) {
  const media = window.matchMedia("(display-mode: standalone)");
  window.addEventListener(READY_EVENT, onChange);
  media.addEventListener("change", onChange);
  return () => {
    window.removeEventListener(READY_EVENT, onChange);
    media.removeEventListener("change", onChange);
  };
}

function snapshot(): InstallState {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return "installed";
  if (window.__dioInstall) return "prompt";
  // iPhone and iPad only install from Safari's Share menu (iPadOS reports itself as a Mac with touch).
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  return ios ? "ios" : "manual";
}

async function install() {
  const event = window.__dioInstall;
  if (!event) return;
  await event.prompt();
  await event.userChoice.catch(() => null);
  // A prompt can only be used once.
  window.__dioInstall = null;
  window.dispatchEvent(new Event(READY_EVENT));
}

/**
 * "Install the app" for phones: one tap where the browser supports it,
 * short steps on iPhone. `onlyWhenInstallable` hides it unless a one-tap
 * install is possible (for Home); otherwise it always explains.
 */
export function InstallApp({
  onlyWhenInstallable = false,
  className,
}: {
  onlyWhenInstallable?: boolean;
  className?: string;
}) {
  const state = useSyncExternalStore(subscribe, snapshot, () => "server" as const);
  const offlineReady = useOfflineReady();
  if (state === "server" || (onlyWhenInstallable && state !== "prompt")) return null;

  return (
    <div className={cn("flex items-start gap-4", className)}>
      <span className="metal-gold grid h-12 w-12 shrink-0 place-items-center rounded-2xl">
        <DeviceMobileIcon size={22} aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">
          <span data-tr-lang="ur" lang="ur" className="urdu-text">
            {state === "installed" ? "ایپ انسٹال ہے" : "فون پر ایپ کی طرح استعمال کریں"}
          </span>
          <span data-tr-lang="en">
            {state === "installed" ? "The app is installed" : "Use it like an app on your phone"}
          </span>
        </p>

        {state === "installed" && (
          <p className="mt-1 text-sm text-muted">You are using Deen o Ibadat from your home screen.</p>
        )}

        {state === "prompt" && (
          <>
            <p className="mt-1 text-sm text-muted">
              Adds Deen o Ibadat to your home screen. It opens full screen, without the browser bar. Free, no app
              store.
            </p>
            <button
              type="button"
              onClick={install}
              className="metal-gold mt-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-5 font-semibold"
            >
              <DownloadSimpleIcon size={18} aria-hidden />
              Install the app
            </button>
          </>
        )}

        {state === "ios" && (
          <ol className="mt-2 list-decimal space-y-1 ps-5 text-sm text-muted">
            <li>Open this page in Safari.</li>
            <li>
              Tap Share <ExportIcon size={14} className="inline align-[-2px]" aria-hidden /> (the square with an
              arrow).
            </li>
            <li>Choose &ldquo;Add to Home Screen&rdquo;, then Add.</li>
          </ol>
        )}

        {state === "manual" && (
          <p className="mt-1 text-sm text-muted">
            On Android, open the browser menu (⋮) and choose &ldquo;Install app&rdquo; or &ldquo;Add to Home
            screen&rdquo;. On a computer, use the install icon in the address bar.
          </p>
        )}

        <p className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-muted">
          {offlineReady ? (
            <>
              <CheckCircleIcon size={15} weight="fill" className="shrink-0 text-accent" aria-hidden />
              <span>
                Offline ready: Home, Prayer, Qibla, Quran, Duas, Tasbeeh and Asaan Mode work without internet (up to 7
                days).
              </span>
            </>
          ) : (
            <span>Core pages save automatically on this device for offline use once opened online.</span>
          )}
        </p>

        <OfflineQuranCard compact className="mt-3" />
      </div>
    </div>
  );
}
