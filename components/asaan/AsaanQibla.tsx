"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircleIcon, CompassIcon } from "@phosphor-icons/react";
import { useLiveLocation, usePrayerSettings } from "@/components/prayer/hooks";
import { distanceKm, qiblaBearing } from "@/lib/prayer";
import { AsaanCard, AsaanLoading, FOCUS } from "./ui";

const KAABA = { lat: 21.4225, lng: 39.8262 };

type OrientationEventWithCompass = DeviceOrientationEvent & { webkitCompassHeading?: number };
type SensorState = "idle" | "on" | "denied" | "unsupported";

/** Live phone heading in degrees from North, active only after the elder taps the compass button. */
function useHeading(active: boolean) {
  const [heading, setHeading] = useState<number | null>(null);

  useEffect(() => {
    if (!active) return;
    const onOrientation = (event: Event) => {
      const e = event as OrientationEventWithCompass;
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
 * High-contrast, large-print Qibla finder for Asaan mode. No decorative animation:
 * large bilingual guidance ("Turn right / left" or "You are facing the Qibla"),
 * clear Kaaba pointer dial, and fallback angle from North.
 */
export function AsaanQibla() {
  const settings = usePrayerSettings();
  useLiveLocation(settings?.auto);
  const [sensor, setSensor] = useState<SensorState>("idle");
  const heading = useHeading(sensor === "on");

  if (!settings) return <AsaanLoading label="Loading Qibla" />;

  const { place } = settings;
  const bearing = qiblaBearing(place);
  const roundedBearing = Math.round(bearing);
  const km = Math.round(distanceKm(place, KAABA));
  const live = sensor === "on" && heading !== null;
  const dialRotation = live ? -heading : 0;
  const offset = live ? ((bearing - heading + 540) % 360) - 180 : null;
  const aligned = offset !== null && Math.abs(offset) <= 6;
  const turnDegrees = offset !== null ? Math.abs(Math.round(offset)) : 0;
  const turnRight = offset !== null && offset > 0;

  async function startCompass() {
    const Orientation = window.DeviceOrientationEvent as
      | (typeof DeviceOrientationEvent & { requestPermission?: () => Promise<"granted" | "denied"> })
      | undefined;
    if (!Orientation) {
      setSensor("unsupported");
      return;
    }
    try {
      if (typeof Orientation.requestPermission === "function") {
        const answer = await Orientation.requestPermission();
        if (answer !== "granted") {
          setSensor("denied");
          return;
        }
      }
      setSensor("on");
    } catch {
      setSensor("denied");
    }
  }

  return (
    <div className="grid gap-5">
      {/* Main large instruction banner */}
      <AsaanCard solid={live ? (aligned ? "#0f5132" : "#2a2350") : "#0f5132"} className="text-center">
        {live ? (
          aligned ? (
            <div aria-live="polite">
              <CheckCircleIcon size={52} weight="fill" className="mx-auto mb-2" aria-hidden />
              <p className="text-3xl font-bold sm:text-4xl">You are facing the Qibla</p>
              <p lang="ur" dir="rtl" className="urdu-text mt-1 text-3xl leading-[1.9] sm:text-4xl">
                آپ کا رخ قبلہ کی طرف ہے
              </p>
            </div>
          ) : (
            <div aria-live="polite">
              <p className="text-4xl font-bold tabular-nums sm:text-5xl">
                Turn {turnRight ? "right" : "left"} {turnDegrees}°
              </p>
              <p lang="ur" dir="rtl" className="urdu-text mt-1 text-3xl leading-[1.9] sm:text-4xl">
                {turnDegrees}° {turnRight ? "دائیں مڑیں" : "بائیں مڑیں"}
              </p>
            </div>
          )
        ) : (
          <div>
            <p className="text-2xl font-semibold">Qibla from North (clockwise)</p>
            <p className="mt-1 text-5xl font-bold tabular-nums sm:text-6xl">{roundedBearing}°</p>
            <p lang="ur" dir="rtl" className="urdu-text mt-1 text-3xl leading-[1.9]">
              شمال سے گھڑی کی سمت {roundedBearing}°
            </p>
          </div>
        )}
      </AsaanCard>

      {/* Large high-contrast Kaaba dial */}
      <AsaanCard className="grid place-items-center py-8">
        <div
          className={`relative aspect-square w-full max-w-[19rem] rounded-full border-4 bg-[#fbf6ea] ${
            aligned ? "border-[#0f5132]" : "border-[#bfa77a]"
          }`}
        >
          {/* Top reference notch when live phone compass is active */}
          {live && (
            <div
              className="absolute left-1/2 -top-3 z-10 h-7 w-2 -translate-x-1/2 rounded-full bg-[#0f5132]"
              aria-hidden
            />
          )}

          <div className="absolute inset-0" style={{ transform: `rotate(${dialRotation}deg)` }}>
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
                  className={`absolute left-1/2 top-3 -translate-x-1/2 text-2xl font-bold ${
                    letter === "N" ? "text-[#0f5132]" : "text-[#3d4f45]"
                  }`}
                >
                  {letter}
                </span>
              </div>
            ))}

            {/* Bold Qibla needle + Kaaba emblem */}
            <div className="absolute inset-0" style={{ transform: `rotate(${bearing}deg)` }} aria-hidden>
              <div className="absolute left-1/2 top-[12%] h-[38%] w-2.5 -translate-x-1/2 rounded-full bg-[#0f5132]" />
              <div className="absolute left-1/2 top-[4%] grid size-14 -translate-x-1/2 place-items-center rounded-2xl border-2 border-[#bfa77a] bg-[#13261d]">
                <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden>
                  <rect x="3" y="4" width="18" height="16" rx="2" fill="#11151e" />
                  <rect x="3" y="8" width="18" height="3" fill="#e2b04a" />
                </svg>
              </div>
            </div>
          </div>

          <div className="absolute left-1/2 top-1/2 size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#0f5132]" />
        </div>

        {sensor !== "on" && (
          <button
            type="button"
            onClick={() => void startCompass()}
            className={`mt-7 flex min-h-20 w-full cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-[#0f5132] bg-[#0f5132] px-5 py-3 text-white ${FOCUS}`}
          >
            <span className="flex items-center gap-3 text-2xl font-bold">
              <CompassIcon size={32} weight="fill" aria-hidden />
              Turn on phone compass
            </span>
            <span lang="ur" dir="rtl" className="urdu-text text-2xl leading-[1.8]">
              فون کا قطب نما چلائیں
            </span>
          </button>
        )}

        {sensor === "on" && heading === null && (
          <div role="status" className="mt-6 text-center">
            <p className="text-2xl font-semibold text-[#13261d]">
              Waiting for compass sensor… If your device has no compass, face {roundedBearing}° from North.
            </p>
            <p lang="ur" dir="rtl" className="urdu-text mt-1 text-2xl leading-[1.9] text-[#0f5132]">
              قطب نما کا انتظار ہے… اگر فون میں قطب نما نہ ہو تو شمال سے {roundedBearing}° رخ کریں۔
            </p>
          </div>
        )}

        {(sensor === "denied" || sensor === "unsupported") && (
          <div role="status" className="mt-6 text-center">
            <p className="text-2xl font-semibold text-[#13261d]">
              {sensor === "denied"
                ? `Compass permission was blocked. Face ${roundedBearing}° clockwise from North.`
                : `This device has no compass sensor. Face ${roundedBearing}° clockwise from North.`}
            </p>
            <p lang="ur" dir="rtl" className="urdu-text mt-1 text-2xl leading-[1.9] text-[#0f5132]">
              شمال سے گھڑی کی سمت {roundedBearing}° کی طرف رخ کریں۔
            </p>
          </div>
        )}
      </AsaanCard>

      {/* Clear elder-friendly instructions */}
      <AsaanCard>
        <p className="text-2xl font-bold text-[#13261d]">Hold the phone flat in your hand, away from metal covers.</p>
        <p lang="ur" dir="rtl" className="urdu-text mt-1 text-2xl leading-[1.9] text-[#0f5132]">
          فون کو ہاتھ میں سیدھا رکھیں اور لوہے یا مقناطیس والے کور سے دور رکھیں۔
        </p>
      </AsaanCard>

      <p className="text-xl text-[#3d4f45]">
        Direction for <b className="text-[#13261d]">{place.name}</b> ({km.toLocaleString("en-US")} km to Makkah). To
        change the city, open{" "}
        <Link href="/prayer" className={`font-bold text-[#0f5132] underline underline-offset-4 ${FOCUS}`}>
          Prayer settings
        </Link>{" "}
        in the full app.
      </p>
    </div>
  );
}
