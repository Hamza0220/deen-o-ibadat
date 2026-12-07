"use client";

import { useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import type { KidsAyah } from "@/lib/kids/content";
import { markGateOpened, readKidsProgress, serverKidsProgress, subscribeKidsProgress } from "@/lib/kids/progress";
import { NoorGate, type GateCredits } from "./NoorGate";
import { Stars } from "./Scenery";
import { WorldMap } from "./WorldMap";

/**
 * Noor World's front page: the Gate of Noor on the first visit (or when asked for again), then the map.
 * Progress is read from this device only.
 */
export function NoorWorld({ gate, credits }: { gate: KidsAyah | null; credits: GateCredits }) {
  const progress = useSyncExternalStore(subscribeKidsProgress, readKidsProgress, serverKidsProgress);
  const [replay, setReplay] = useState(false);

  /** Changes scene with a soft cross-fade where the browser supports view transitions. */
  function changeScene(update: () => void) {
    const run = () => {
      flushSync(update);
      window.scrollTo(0, 0);
    };
    if (typeof document.startViewTransition === "function") document.startViewTransition(run);
    else run();
  }

  if (!progress) return <NightLoading />;

  if (!progress.gateOpened || replay) {
    return (
      <NoorGate
        ayah={gate}
        credits={credits}
        onEnter={() =>
          changeScene(() => {
            markGateOpened();
            setReplay(false);
          })
        }
      />
    );
  }

  return <WorldMap progress={progress} onReplay={() => changeScene(() => setReplay(true))} />;
}

/** Shown for a moment while this device's progress is read (and while the gate's ayah loads). */
export function NightLoading() {
  return (
    <div className="relative flex min-h-svh flex-1 items-center justify-center bg-[#0b1026]" role="status">
      <Stars className="absolute inset-0" count={40} />
      <span className="sr-only">Loading Noor World</span>
    </div>
  );
}
