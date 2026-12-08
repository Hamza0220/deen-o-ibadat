"use client";

import { useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import type { KidsAyah } from "@/lib/kids/content";
import { markGateOpened, readKidsProgress, serverKidsProgress, subscribeKidsProgress } from "@/lib/kids/progress";
import { activeProfile, readProfiles, serverProfiles, setActiveProfile, subscribeProfiles } from "@/lib/profiles";
import { NoorGate, type GateCredits } from "./NoorGate";
import { Stars } from "./Scenery";
import { WhoIsLearning } from "./WhoIsLearning";
import { WorldMap } from "./WorldMap";

/**
 * Noor World's front page: "who is learning?" when the family has child profiles, the Gate of Noor on a
 * child's first visit (or when asked for again), then the map. Progress and profiles stay on this device.
 */
export function NoorWorld({ gate, credits }: { gate: KidsAyah | null; credits: GateCredits }) {
  const progress = useSyncExternalStore(subscribeKidsProgress, readKidsProgress, serverKidsProgress);
  const profiles = useSyncExternalStore(subscribeProfiles, readProfiles, serverProfiles);
  const [replay, setReplay] = useState(false);
  const [guest, setGuest] = useState(false);

  /** Changes scene with a soft cross-fade where the browser supports view transitions. */
  function changeScene(update: () => void) {
    const run = () => {
      flushSync(update);
      window.scrollTo(0, 0);
    };
    if (typeof document.startViewTransition === "function") document.startViewTransition(run);
    else run();
  }

  if (!progress || !profiles) return <NightLoading />;

  const kids = profiles.profiles.filter((p) => p.kind === "kid");
  const learner = activeProfile(profiles);
  if (kids.length > 0 && learner?.kind !== "kid" && !guest) {
    return (
      <WhoIsLearning
        kids={kids}
        onPick={(id) => changeScene(() => setActiveProfile(id))}
        onGuest={() => changeScene(() => setGuest(true))}
      />
    );
  }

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

  return (
    <WorldMap
      progress={progress}
      learner={learner?.kind === "kid" ? learner : null}
      onReplay={() => changeScene(() => setReplay(true))}
      onSwitch={kids.length > 1 ? () => changeScene(() => setActiveProfile(null)) : undefined}
    />
  );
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
