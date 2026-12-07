"use client";

import { useSyncExternalStore } from "react";
import { parsePrayerSettings, readPrayerRaw, subscribePrayer, type PrayerSettings } from "@/lib/prayer";

/** Saved prayer settings (place, method, Asr). Null until the page runs in the browser. */
export function usePrayerSettings(): PrayerSettings | null {
  const raw = useSyncExternalStore(subscribePrayer, readPrayerRaw, () => null);
  return raw === null ? null : parsePrayerSettings(raw);
}

function subscribeClock(onChange: () => void) {
  const id = window.setInterval(onChange, 1000);
  return () => window.clearInterval(id);
}
const second = () => Math.floor(Date.now() / 1000);

/** The current time, updated every second. Null on the server, so nothing date-based is prerendered. */
export function useNow(): Date | null {
  const s = useSyncExternalStore(subscribeClock, second, () => null);
  return s === null ? null : new Date(s * 1000);
}
