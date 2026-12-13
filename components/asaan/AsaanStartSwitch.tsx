"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { leftAsaanThisVisit, readAsaanStart, setAsaanStart, subscribeAsaan } from "@/lib/asaan";

/** Settings card: open Asaan mode now, and the switch "open Asaan mode when the app starts on this device". */
export function AsaanStartSwitch() {
  const on = useSyncExternalStore(subscribeAsaan, readAsaanStart, () => false);
  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted">
        A simple version with large text and six big buttons: prayer times, sehri and iftar, Qibla direction,
        listening to the Quran, tasbeeh and duas. Made for elders, and for anyone who finds small text hard.
      </p>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
        <input
          type="checkbox"
          checked={on}
          onChange={(e) => setAsaanStart(e.target.checked)}
          className="size-5 accent-[var(--accent)]"
        />
        Open Asaan mode when the app starts on this device
      </label>
      <Link
        href="/asaan"
        className="neu-raised-sm neu-press inline-flex min-h-11 w-fit items-center gap-2 rounded-full px-5 text-sm font-semibold"
      >
        Open Asaan mode
        <span lang="ur" className="urdu-text font-normal">
          آسان موڈ
        </span>
        <ArrowRightIcon size={16} weight="bold" aria-hidden />
      </Link>
    </div>
  );
}

/**
 * Placed on Home: when the switch is on, Home sends the reader to Asaan mode, unless they chose "Full app" during
 * this visit. Draws nothing.
 */
export function AsaanAutoOpen() {
  const router = useRouter();
  useEffect(() => {
    if (readAsaanStart() && !leftAsaanThisVisit()) {
      if (!navigator.onLine) window.location.replace("/asaan");
      else router.replace("/asaan");
    }
  }, [router]);
  return null;
}
