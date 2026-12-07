"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CompassIcon, MapPinIcon } from "@phosphor-icons/react";
import { qiblaBearing } from "@/lib/prayer";
import { cn } from "@/lib/cn";
import { usePrayerSettings } from "./hooks";

const KAABA = { lat: 21.4225, lng: 39.8262 };

/** Great-circle distance in km. */
function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

type OrientationEventWithCompass = DeviceOrientationEvent & { webkitCompassHeading?: number };
type SensorState = "idle" | "on" | "denied" | "unsupported";

/** Live phone heading (degrees from north), once the reader taps "Use compass". */
function useHeading(active: boolean) {
  const [heading, setHeading] = useState<number | null>(null);

  useEffect(() => {
    if (!active) return;
    const onOrientation = (event: Event) => {
      const e = event as OrientationEventWithCompass;
      // iPhone gives the compass heading directly; Android gives alpha (counter-clockwise from north).
      if (typeof e.webkitCompassHeading === "number") setHeading(e.webkitCompassHeading);
      else if (e.absolute && typeof e.alpha === "number") setHeading((360 - e.alpha) % 360);
    };
    const type = "ondeviceorientationabsolute" in window ? "deviceorientationabsolute" : "deviceorientation";
    window.addEventListener(type, onOrientation);
    return () => window.removeEventListener(type, onOrientation);
  }, [active]);

  return heading;
}

/**
 * Qibla direction for the saved city or location. With a phone compass the
 * dial turns as the phone turns; without one it shows the angle from north.
 */
export function QiblaCompass() {
  const settings = usePrayerSettings();
  const [sensor, setSensor] = useState<SensorState>("idle");
  const heading = useHeading(sensor === "on");

  if (!settings) return <div className="neu-inset h-[28rem] motion-safe:animate-pulse" aria-hidden />;

  const { place } = settings;
  const bearing = qiblaBearing(place);
  const km = Math.round(distanceKm(place, KAABA));
  const live = sensor === "on" && heading !== null;
  // Turn the whole dial so that north on the dial points to real north.
  const dialRotation = live ? -heading : 0;
  const offset = live ? ((bearing - heading + 540) % 360) - 180 : null;
  const aligned = offset !== null && Math.abs(offset) <= 5;

  async function startCompass() {
    const Orientation = window.DeviceOrientationEvent as
      | (typeof DeviceOrientationEvent & { requestPermission?: () => Promise<"granted" | "denied"> })
      | undefined;
    if (!Orientation) return setSensor("unsupported");
    try {
      // iPhone asks the reader first; other phones allow it directly.
      if (typeof Orientation.requestPermission === "function") {
        const answer = await Orientation.requestPermission();
        if (answer !== "granted") return setSensor("denied");
      }
      setSensor("on");
    } catch {
      setSensor("denied");
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section aria-label="Qibla compass" className="neu-raised grain grid place-items-center p-6 sm:p-10 lg:col-span-2">
        <div className="relative z-[2] w-full max-w-sm">
          <div
            className={cn(
              "neu-inset relative mx-auto aspect-square w-full rounded-full transition-shadow duration-300",
              aligned && "ring-4 ring-[var(--accent)]",
            )}
          >
            <div
              className="absolute inset-0 motion-safe:transition-transform motion-safe:duration-200"
              style={{ transform: `rotate(${dialRotation}deg)` }}
            >
              {/* Compass letters */}
              {(
                [
                  ["N", 0],
                  ["E", 90],
                  ["S", 180],
                  ["W", 270],
                ] as const
              ).map(([letter, deg]) => (
                <div key={letter} className="absolute inset-0" style={{ transform: `rotate(${deg}deg)` }} aria-hidden>
                  <span
                    className={cn(
                      "absolute left-1/2 top-3 -translate-x-1/2 text-sm font-semibold",
                      letter === "N" ? "text-accent" : "text-muted",
                    )}
                  >
                    {letter}
                  </span>
                </div>
              ))}
              {/* Qibla needle */}
              <div
                className="absolute inset-0"
                style={{ transform: `rotate(${bearing}deg)` }}
                aria-hidden
              >
                <div className="absolute left-1/2 top-[8%] h-[42%] w-1.5 -translate-x-1/2 rounded-full bg-gradient-to-b from-[#e2b04a] to-[#b97f21]" />
                <div className="metal-gold absolute left-1/2 top-[4%] grid h-11 w-11 -translate-x-1/2 place-items-center rounded-xl">
                  {/* Kaaba: a simple cube */}
                  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
                    <rect x="4" y="5" width="16" height="15" rx="1.5" fill="#11151e" />
                    <rect x="4" y="8.5" width="16" height="2.2" fill="#e2b04a" />
                  </svg>
                </div>
              </div>
            </div>
            <div className="neu-raised-sm absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full" />
            {/* Phone's own direction: always straight up */}
            {live && (
              <div className="absolute left-1/2 top-0 h-6 w-0.5 -translate-x-1/2 bg-[var(--text)]" aria-hidden />
            )}
          </div>

          <p className="mt-6 text-center text-lg font-semibold" aria-live="polite">
            {live ? (
              aligned ? (
                <>
                  <span data-tr-lang="ur" lang="ur" className="urdu-text">
                    آپ کا رخ قبلہ کی طرف ہے
                  </span>
                  <span data-tr-lang="en">You are facing the Qibla</span>
                </>
              ) : (
                `Turn ${offset! > 0 ? "right" : "left"} ${Math.abs(Math.round(offset!))}°`
              )
            ) : (
              <>
                Qibla is <span className="text-accent">{Math.round(bearing)}°</span> from north, clockwise
              </>
            )}
          </p>
        </div>
      </section>

      <section aria-labelledby="qibla-place" className="neu-raised content-start p-6">
        <h2 id="qibla-place" className="flex items-center gap-2 font-semibold">
          <MapPinIcon size={18} aria-hidden /> {place.name}
        </h2>
        <p className="mt-1 text-sm text-muted">
          {km.toLocaleString("en-US")} km to the Kaaba · {Math.round(bearing)}° from north
        </p>
        <Link href="/prayer" className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-accent underline-offset-4 hover:underline">
          Change city or use my location
        </Link>

        {sensor !== "on" && (
          <button
            type="button"
            onClick={startCompass}
            className="metal-gold mt-4 inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 font-semibold"
          >
            <CompassIcon size={18} aria-hidden />
            Use the phone compass
          </button>
        )}
        {sensor === "on" && heading === null && (
          <p role="status" className="mt-4 text-sm text-muted">
            Waiting for the compass… If nothing happens, this device has no compass. Use the angle from north instead.
          </p>
        )}
        {sensor === "denied" && (
          <p role="status" className="mt-4 text-sm text-muted">
            Compass access was not allowed. You can still use the angle from north.
          </p>
        )}
        {sensor === "unsupported" && (
          <p role="status" className="mt-4 text-sm text-muted">This browser has no compass. Use the angle from north.</p>
        )}

        <ul className="mt-5 list-disc space-y-1.5 ps-5 text-xs leading-5 text-muted">
          <li>Hold the phone flat, away from metal and magnets.</li>
          <li>If the direction looks wrong, move the phone in a figure 8 to calibrate.</li>
          <li>Calculated as the shortest path on the globe (great circle) to the Kaaba.</li>
        </ul>
      </section>
    </div>
  );
}
