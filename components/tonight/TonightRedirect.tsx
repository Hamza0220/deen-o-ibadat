"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { nightOn, readTaraweehStart } from "@/lib/ramadan";

/**
 * /tonight opens the right night: from the Taraweeh start date saved on this
 * device, or night 1 as a preview before Ramadan.
 */
export function TonightRedirect() {
  const router = useRouter();
  useEffect(() => {
    const start = readTaraweehStart();
    const night = (start && nightOn(start)) || 1;
    router.replace(`/tonight/${night}`);
  }, [router]);

  return (
    <div aria-busy="true" aria-label="Opening tonight" className="grid gap-6 lg:grid-cols-3">
      <div className="neu-raised h-72 motion-safe:animate-pulse lg:col-span-2" />
      <div className="neu-raised h-72 motion-safe:animate-pulse" />
    </div>
  );
}
