"use client";

import { useEffect, useRef, useState } from "react";
import { MicrophoneStageIcon, PlayIcon, StopIcon } from "@phosphor-icons/react";
import { playFresh, wasInterrupted } from "@/components/tonight/audio";
import type { QiratAyah } from "@/lib/kids/content";
import { TAJWEED_GROUPS, type TajweedGroup } from "@/lib/kids/tajweed-rules";
import { CardTitle, type HeadingRef } from "./cardParts";
import type { GateCredits } from "./NoorGate";

/**
 * Recite after the Qari: the child hears one ayah (Mishary al-Afasy, a human voice), 1, 3 or 5 times, at normal
 * or slower speed, and with "Your turn" on, a quiet pause after each time to recite it back. The Arabic is
 * shown with Quran Foundation's tajweed colours; the rules are named, not explained (a teacher does that).
 */

type Phase = "idle" | "playing" | "turn";
type Options = { times: number; slow: boolean; yourTurn: boolean };

/** Plays one ayah file several times, with an optional pause after each time for the child to recite. */
function useRecitePlayer(url: string | null) {
  const element = useRef<HTMLAudioElement | null>(null);
  const options = useRef<Options>({ times: 1, slow: false, yourTurn: false });
  const roundRef = useRef(0);
  const timer = useRef(0);
  const frame = useRef(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [round, setRound] = useState(0);
  const [turnProgress, setTurnProgress] = useState(0);

  function clearWaits() {
    window.clearTimeout(timer.current);
    cancelAnimationFrame(frame.current);
  }

  function stop() {
    clearWaits();
    element.current?.pause();
    setPhase("idle");
    setRound(0);
    setTurnProgress(0);
  }

  // Stop everything when the card goes away.
  useEffect(() => {
    return () => {
      window.clearTimeout(timer.current);
      cancelAnimationFrame(frame.current);
      element.current?.pause();
    };
  }, []);

  function playRound(n: number) {
    const el = element.current;
    if (!el) return;
    roundRef.current = n;
    setRound(n);
    setPhase("playing");
    if (el.error) el.load(); // fetch it again after a failure (a moment without internet)
    el.playbackRate = options.current.slow ? 0.75 : 1;
    el.currentTime = 0;
    playFresh(el).catch((error: unknown) => {
      if (!wasInterrupted(error)) stop();
    });
  }

  function afterRound() {
    const { times, yourTurn } = options.current;
    const next = roundRef.current + 1;
    const goOn = () => (next <= times ? playRound(next) : stop());
    if (!yourTurn) {
      // A short breath between repeats.
      if (next <= times) timer.current = window.setTimeout(goOn, 700);
      else stop();
      return;
    }
    // The child's turn lasts a little longer than the Qari's normal-speed recitation.
    const el = element.current;
    const turnMs = Math.max(2500, (el && Number.isFinite(el.duration) ? el.duration : 4) * 1000 * 1.25);
    const startedAt = performance.now();
    setPhase("turn");
    const tick = () => {
      const done = (performance.now() - startedAt) / turnMs;
      setTurnProgress(Math.min(1, done));
      if (done < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    timer.current = window.setTimeout(() => {
      setTurnProgress(0);
      goOn();
    }, turnMs);
  }

  function start(next: Options) {
    if (!url) return;
    clearWaits();
    options.current = next;
    if (!element.current) {
      const el = new Audio(url);
      el.preload = "auto";
      el.addEventListener("ended", afterRound);
      // Paused by the phone (a call, the lock screen): back to the start button
      el.addEventListener("pause", () => {
        if (el.paused && !el.ended && !el.error) stop();
      });
      element.current = el;
    }
    playRound(1);
  }

  return { available: url !== null, phase, round, turnProgress, start, stop };
}

/** One ayah in tajweed colours; plain words if the source has no colours */
function TajweedText({ ayah }: { ayah: QiratAyah }) {
  return (
    <p lang="ar" dir="rtl" translate="no" className="quran-text text-center text-3xl leading-[2.1] sm:text-4xl">
      {ayah.tajweed
        ? ayah.tajweed.map((piece, i) => (
            <span key={i} style={piece.group ? { color: TAJWEED_GROUPS[piece.group].color } : undefined}>
              {piece.text}
            </span>
          ))
        : ayah.words.map((w) => w.text).join(" ")}
    </p>
  );
}

function Segmented<T extends string | number>({
  label,
  value,
  choices,
  onChange,
}: {
  label: string;
  value: T;
  choices: { value: T; en: string; ur: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="text-center">
      <legend className="mx-auto mb-1 text-xs font-extrabold uppercase tracking-[0.14em] text-[#0b1026]/60">{label}</legend>
      <div className="inline-flex gap-1 rounded-full bg-[#0b1026]/6 p-1">
        {choices.map((c) => (
          <button
            key={String(c.value)}
            type="button"
            onClick={() => onChange(c.value)}
            aria-pressed={value === c.value}
            className={`min-h-11 rounded-full px-3 text-sm font-bold transition-colors ${value === c.value ? "bg-[#f5c451] text-[#2a2350] shadow" : "text-[#0b1026]/70"}`}
          >
            {c.en}
            {c.ur && (
              <span lang="ur" className="urdu-text ml-1 font-normal">
                {c.ur}
              </span>
            )}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function ReciteCard({ ayat, credits, headingRef }: { ayat: QiratAyah[]; credits: GateCredits; headingRef: HeadingRef }) {
  const [at, setAt] = useState(0);
  const [times, setTimes] = useState(3);
  const [slow, setSlow] = useState(false);
  const [yourTurn, setYourTurn] = useState(true);
  const ayah = ayat[at];

  return (
    <>
      <CardTitle icon={<MicrophoneStageIcon weight="fill" className="size-5" aria-hidden />} en="Recite with the Qari" ur="قاری کے ساتھ پڑھیں" headingRef={headingRef} />
      <p className="mt-3 text-center font-bold">
        Listen, then recite it yourself. Repeat until it feels easy.
        <span lang="ur" className="urdu-text block font-normal">
          سنیں، پھر خود پڑھیں۔ اتنا دہرائیں کہ آسان ہو جائے
        </span>
      </p>

      {ayat.length > 1 && (
        <div className="mt-4 flex flex-wrap justify-center gap-2" role="group" aria-label="Choose an ayah">
          {ayat.map((a, i) => (
            <button
              key={a.key}
              type="button"
              onClick={() => setAt(i)}
              aria-pressed={i === at}
              className={`clay clay-press min-h-11 min-w-11 px-3 text-sm font-extrabold [border-radius:14px] ${i === at ? "[--clay:#f5c451]" : "[--clay:#fff4dc]"}`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}

      {/* Keyed by ayah so a new ayah starts with a fresh player */}
      <AyahReciter key={ayah.key} ayah={ayah} times={times} slow={slow} yourTurn={yourTurn} />

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Segmented
          label="Times"
          value={times}
          onChange={setTimes}
          choices={[
            { value: 1, en: "1×", ur: "" },
            { value: 3, en: "3×", ur: "" },
            { value: 5, en: "5×", ur: "" },
          ]}
        />
        <Segmented
          label="Speed"
          value={slow ? "slow" : "normal"}
          onChange={(v) => setSlow(v === "slow")}
          choices={[
            { value: "normal", en: "Normal", ur: "" },
            { value: "slow", en: "Slow", ur: "آہستہ" },
          ]}
        />
        <Segmented
          label="Your turn"
          value={yourTurn ? "on" : "off"}
          onChange={(v) => setYourTurn(v === "on")}
          choices={[
            { value: "on", en: "On", ur: "" },
            { value: "off", en: "Off", ur: "" },
          ]}
        />
      </div>

      <TajweedLegend ayat={ayat} />
      <p className="mt-4 border-t border-[#0b1026]/10 pt-3 text-center text-xs leading-relaxed text-[#0b1026]/60">
        <span className="font-bold text-[#7a5a14]">Quran {ayah.key}</span> · Recited by {credits.reciter} · Tajweed
        colours and text: Quran Foundation · Urdu: {credits.ur}
      </p>
    </>
  );
}

function AyahReciter({ ayah, times, slow, yourTurn }: { ayah: QiratAyah; times: number; slow: boolean; yourTurn: boolean }) {
  const player = useRecitePlayer(ayah.audio?.url ?? null);
  const busy = player.phase !== "idle";
  return (
    <div className="mt-4 rounded-[24px] bg-white/60 p-4 shadow-inner">
      <TajweedText ayah={ayah} />
      <p lang="ur" dir="rtl" className="urdu-text mt-2 text-center text-lg text-[#0b1026]/80">
        {ayah.urdu}
      </p>

      <div className="mt-4 flex flex-col items-center gap-3">
        <button
          type="button"
          disabled={!player.available}
          onClick={() => (busy ? player.stop() : player.start({ times, slow, yourTurn }))}
          className="clay clay-press flex min-h-16 items-center gap-3 px-6 font-extrabold [--clay:#3cc6b4] disabled:opacity-40"
        >
          <span className="grid size-11 place-items-center rounded-full bg-white/50">
            {busy ? <StopIcon weight="fill" className="size-6" aria-hidden /> : <PlayIcon weight="fill" className="size-6 translate-x-0.5" aria-hidden />}
          </span>
          <span className="text-left leading-tight">
            {busy ? "Stop" : "Listen and repeat"}
            <span lang="ur" className="urdu-text block text-base font-normal leading-[1.9]">
              {busy ? "روکیں" : "سنیں اور دہرائیں"}
            </span>
          </span>
        </button>

        <div className="min-h-14 text-center" aria-live="polite">
          {player.phase === "playing" && (
            <p className="font-bold">
              Listen · round {player.round} of {times}
              <span lang="ur" className="urdu-text block font-normal">
                غور سے سنیں
              </span>
            </p>
          )}
          {player.phase === "turn" && (
            <div>
              <p className="font-extrabold text-[#2f8f5b]">
                Now you recite
                <span lang="ur" className="urdu-text mx-2 font-normal">
                  اب آپ پڑھیں
                </span>
              </p>
              <div className="mx-auto mt-2 h-2.5 w-48 overflow-hidden rounded-full bg-[#0b1026]/10" aria-hidden>
                <div className="h-full rounded-full bg-[#3cc6b4]" style={{ width: `${player.turnProgress * 100}%` }} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TajweedLegend({ ayat }: { ayat: QiratAyah[] }) {
  const present = new Set<TajweedGroup>();
  for (const a of ayat) for (const p of a.tajweed ?? []) if (p.group) present.add(p.group);
  if (present.size === 0) return null;
  return (
    <div className="mt-5 rounded-[20px] bg-[#0b1026]/5 p-3">
      <p className="text-center text-xs font-extrabold uppercase tracking-[0.14em] text-[#0b1026]/60">
        Tajweed colours · <span lang="ur">تجوید کے رنگ</span>
      </p>
      <ul className="mt-2 flex flex-wrap justify-center gap-2">
        {(Object.keys(TAJWEED_GROUPS) as TajweedGroup[])
          .filter((g) => present.has(g))
          .map((g) => (
            <li key={g} className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-sm font-bold">
              <span className="size-3 rounded-full" style={{ background: TAJWEED_GROUPS[g].color }} aria-hidden />
              {TAJWEED_GROUPS[g].en}
              <span lang="ur" className="urdu-text font-normal">
                {TAJWEED_GROUPS[g].ur}
              </span>
            </li>
          ))}
      </ul>
      <p className="mt-2 text-center text-xs text-[#0b1026]/65">
        Ask your teacher what each colour means. ·{" "}
        <span lang="ur" className="urdu-text">
          ہر رنگ کا مطلب اپنے استاد سے پوچھیں
        </span>
      </p>
    </div>
  );
}
