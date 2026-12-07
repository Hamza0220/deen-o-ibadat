"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  distanceKm,
  parsePrayerSettings,
  placeFromCoords,
  readPrayerRaw,
  savePrayerSettings,
  subscribePrayer,
  type PrayerSettings,
} from "@/lib/prayer";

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

/* ------------------------------ Live location ------------------------------ */

export type LocateState = "idle" | "locating" | "live" | "denied" | "unavailable";

// One shared state for every component on the page (Home card, prayer page, Qibla).
let locateState: LocateState = "idle";
let lastRequest = 0;
const listeners = new Set<() => void>();

function setLocateState(next: LocateState) {
  locateState = next;
  listeners.forEach((l) => l());
}

/** Ask again at most every 5 minutes, unless the reader taps "Update location". */
const REFRESH_MS = 5 * 60 * 1000;

/**
 * Gets the device's location and saves it as the place for prayer times.
 * `manual` (a tap on the button) always asks and turns live location on.
 */
export function requestLocation(manual = false) {
  if (!manual && Date.now() - lastRequest < REFRESH_MS) return;
  lastRequest = Date.now();
  if (!("geolocation" in navigator)) {
    setLocateState("unavailable");
    return;
  }
  setLocateState("locating");
  navigator.geolocation.getCurrentPosition(
    (position) => {
      const current = parsePrayerSettings(readPrayerRaw());
      // The reader picked a city while we were waiting: respect that choice.
      if (!manual && !current.auto) {
        setLocateState("idle");
        return;
      }
      const place = placeFromCoords(position.coords.latitude, position.coords.longitude);
      const moved = !current.place.gps || distanceKm(current.place, place) > 0.5 || current.place.name !== place.name;
      if (moved || !current.auto) savePrayerSettings({ ...current, place, auto: true });
      setLocateState("live");
    },
    (error) => setLocateState(error.code === error.PERMISSION_DENIED ? "denied" : "unavailable"),
    // A location up to 5 minutes old is fine; low accuracy saves battery and is enough for prayer times.
    { enableHighAccuracy: false, timeout: 15000, maximumAge: REFRESH_MS },
  );
}

function subscribeLocate(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

/**
 * While live location is on: finds the reader's location when the page opens
 * and again whenever they come back to the app, so the times follow them.
 * Returns the current status for the UI.
 */
export function useLiveLocation(auto: boolean | undefined): LocateState {
  useEffect(() => {
    if (!auto) return;
    requestLocation();
    const onVisible = () => document.visibilityState === "visible" && requestLocation();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [auto]);
  return useSyncExternalStore(subscribeLocate, () => locateState, () => "idle" as const);
}
