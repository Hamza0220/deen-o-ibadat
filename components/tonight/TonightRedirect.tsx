"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { masjidPortionForNight, nightOn, readMasjidPace, readTaraweehStart } from "@/lib/ramadan";

/**
 * /tonight opens the right juz: from the Taraweeh start date and Masjid Pace
 * saved on this device, or juz 1 as a preview before Ramadan.
 */
export function TonightRedirect() {
  const router = useRouter();
  useEffect(() => {
    const start = readTaraweehStart();
    const night = (start && nightOn(start)) || 1;
    const portion = masjidPortionForNight(night, readMasjidPace());
    const target = `/tonight/${portion.primaryJuz}`;
    if (!navigator.onLine) {
      window.location.replace(target);
      return;
    }
    router.replace(target);
  }, [router]);

  return (
    <div aria-busy="true" aria-label="Opening tonight" className="grid gap-6 lg:grid-cols-3">
      <div className="neu-raised h-72 motion-safe:animate-pulse lg:col-span-2" />
      <div className="neu-raised h-72 motion-safe:animate-pulse" />
    </div>
  );
}
