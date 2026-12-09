"use client";

import { useState, useSyncExternalStore } from "react";
import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react";
import { readAsaanCount, setAsaanCount, subscribeAsaan } from "@/lib/asaan";
import { FOCUS } from "./ui";

/**
 * Asaan tasbeeh: one very large button and one large number. A gentle buzz on each tap and a longer one at every
 * 33. Starting again asks once more, so a slip of the finger never loses the count. Kept on this device.
 */
export function AsaanTasbeeh() {
  const count = useSyncExternalStore(subscribeAsaan, readAsaanCount, () => 0);
  const [confirming, setConfirming] = useState(false);

  function tap() {
    const next = count + 1;
    setAsaanCount(next);
    setConfirming(false);
    if ("vibrate" in navigator) navigator.vibrate(next % 33 === 0 ? [80, 60, 80] : 15);
  }

  const round = count % 33;
  const rounds = Math.floor(count / 33);

  return (
    <div className="grid justify-items-center gap-6 text-center">
      <p className="text-8xl font-bold tabular-nums leading-none" aria-live="polite" aria-atomic>
        {count}
      </p>
      <p className="text-2xl font-semibold text-[#3d4f45]">
        {rounds > 0 ? `${rounds} × 33 done · ` : ""}
        {round} of 33
      </p>

      <button
        type="button"
        onClick={tap}
        className={`grid size-64 place-items-center rounded-full border-4 border-[#0f5132] bg-[#0f5132] text-white shadow-[0_10px_0_#0a3622] active:translate-y-1 active:shadow-[0_6px_0_#0a3622] sm:size-72 ${FOCUS}`}
      >
        <span>
          <span className="block text-4xl font-bold">Tap</span>
          <span lang="ur" className="urdu-text block text-4xl leading-[1.9]">
            دبائیں
          </span>
        </span>
      </button>

      {count > 0 &&
        (confirming ? (
          <div className="grid w-full gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setAsaanCount(0);
                setConfirming(false);
              }}
              className={`min-h-16 rounded-2xl border-2 border-[#9c3d2e] bg-[#9c3d2e] px-5 text-2xl font-bold text-white ${FOCUS}`}
            >
              Yes, start from 0
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className={`min-h-16 rounded-2xl border-2 border-[#d9cdb3] bg-white px-5 text-2xl font-bold ${FOCUS}`}
            >
              No, keep counting
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className={`inline-flex min-h-16 items-center gap-3 rounded-2xl border-2 border-[#d9cdb3] bg-white px-6 text-2xl font-bold ${FOCUS}`}
          >
            <ArrowCounterClockwiseIcon size={28} weight="bold" aria-hidden />
            Start again
            <span lang="ur" className="urdu-text font-normal">
              دوبارہ شروع
            </span>
          </button>
        ))}
    </div>
  );
}
