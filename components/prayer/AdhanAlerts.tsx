"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  BellRingingIcon,
  BellSimpleSlashIcon,
  MoonIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  StopIcon,
  XIcon,
} from "@phosphor-icons/react";
import { announcePlay, onOtherPlay } from "@/components/tonight/audio";
import { cn } from "@/lib/cn";
import {
  ADHAN_TEST_EVENT,
  ADHAN_VOICE,
  ALERT_PRAYERS,
  ALERT_WINDOW_MS,
  PRE_SEHRI_OPTIONS,
  SEHRI_TEST_EVENT,
  adhanUrl,
  parseAdhan,
  readAdhanRaw,
  saveAdhan,
  subscribeAdhan,
  type AdhanSettings,
  type AlertPrayer,
  type PreSehriMinutes,
} from "@/lib/adhan";
import { PRAYERS, formatTime, prayerDay } from "@/lib/prayer";
import { useNow, usePrayerSettings } from "./hooks";

/**
 * The prayer-time and pre-Sehri alerts. While the app is open (or installed and running),
 * when a prayer's time enters it shows a banner, vibrates, shows a notification if allowed,
 * and plays the recorded adhan (lib/adhan.ts). When a pre-Sehri reminder is set, it plays
 * a gentle chime before Fajr (never the adhan, so Fajr is not confused).
 */

function useAdhanSettings(): AdhanSettings {
  const raw = useSyncExternalStore(subscribeAdhan, readAdhanRaw, () => "");
  return useMemo(() => parseAdhan(raw), [raw]);
}

const noopSubscribe = () => () => {};
const readPermission = (): NotificationPermission | "unsupported" =>
  "Notification" in window ? Notification.permission : "unsupported";

const nameOf = (key: AlertPrayer) => PRAYERS.find((p) => p.key === key) ?? PRAYERS[0];

/** Gentle two-note Web Audio chime for the pre-Sehri reminder (no computer speech, not the adhan). */
function playSehriChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25]; // C5 -> E5 soft chime
    notes.forEach((freq, i) => {
      const start = ctx.currentTime + i * 0.22;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.6);
    });
    window.setTimeout(() => void ctx.close().catch(() => {}), 1400);
  } catch {
    // Web Audio blocked or unavailable: the banner and vibration still work.
  }
}

type ActiveAlert =
  | { kind: "prayer"; key: AlertPrayer; at: Date; id: string; testing: boolean }
  | { kind: "pre-sehri"; fajrAt: Date; minutes: number; id: string; testing: boolean };

/** Mounted once in the app shell. Draws nothing unless a prayer or pre-Sehri alert is active (or tested). */
export function AdhanAlerts() {
  const adhan = useAdhanSettings();
  const settings = usePrayerSettings();
  const now = useNow();
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [blocked, setBlocked] = useState(false);
  const [playingSound, setPlayingSound] = useState(false);
  const [testAlert, setTestAlert] = useState<"prayer" | "pre-sehri" | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  function stopAlertAudio() {
    const el = audioRef.current;
    audioRef.current = null;
    if (el) {
      el.pause();
      el.currentTime = 0;
    }
  }

  function startAlertAudio(url: string) {
    stopAlertAudio();
    const audio = new Audio(url);
    audioRef.current = audio;
    audio.addEventListener("playing", () => {
      if (audioRef.current === audio) {
        setBlocked(false);
        setPlayingSound(true);
      }
    });
    audio.addEventListener("ended", () => {
      if (audioRef.current === audio) {
        audioRef.current = null;
        setPlayingSound(false);
      }
    });
    audio.addEventListener("pause", () => {
      setPlayingSound(false);
    });
    announcePlay("adhan-alert");
    audio.play().catch(() => {
      if (audioRef.current === audio) {
        audioRef.current = null;
        setPlayingSound(false);
        setBlocked(true);
      }
    });
  }

  // Stop the adhan banner sound if another recitation/audio starts elsewhere in the app.
  useEffect(() => onOtherPlay("adhan-alert", stopAlertAudio), []);

  // Test buttons on the prayer page.
  useEffect(() => {
    const onPrayerTest = () => setTestAlert((old) => (old === "prayer" ? null : "prayer"));
    const onSehriTest = () => setTestAlert((old) => (old === "pre-sehri" ? null : "pre-sehri"));
    window.addEventListener(ADHAN_TEST_EVENT, onPrayerTest);
    window.addEventListener(SEHRI_TEST_EVENT, onSehriTest);
    return () => {
      window.removeEventListener(ADHAN_TEST_EVENT, onPrayerTest);
      window.removeEventListener(SEHRI_TEST_EVENT, onSehriTest);
    };
  }, []);

  // Which alert is active right now: derived from the clock, never stored.
  let live: ActiveAlert | null = null;
  if (settings && now) {
    const pDay = prayerDay(settings, now);
    if (adhan.on) {
      for (const key of ALERT_PRAYERS) {
        const at = pDay.today[key];
        const since = now.getTime() - at.getTime();
        if (adhan.prayers[key] && since >= 0 && since < ALERT_WINDOW_MS) {
          live = { kind: "prayer", key, at, id: `${at.toISOString()}:${key}`, testing: false };
          break;
        }
      }
    }
    if (!live && adhan.preSehriMinutes > 0) {
      for (const fajrAt of [pDay.today.fajr, pDay.tomorrow.fajr]) {
        const triggerAt = new Date(fajrAt.getTime() - adhan.preSehriMinutes * 60_000);
        const since = now.getTime() - triggerAt.getTime();
        if (since >= 0 && since < ALERT_WINDOW_MS) {
          const minutesLeft = Math.max(1, Math.ceil((fajrAt.getTime() - now.getTime()) / 60_000));
          live = {
            kind: "pre-sehri",
            fajrAt,
            minutes: minutesLeft,
            id: `sehri:${fajrAt.toISOString()}:${adhan.preSehriMinutes}`,
            testing: false,
          };
          break;
        }
      }
    }
  }

  let candidate: ActiveAlert | null = live;
  if (testAlert === "prayer") {
    candidate = { kind: "prayer", key: "asr", at: now ?? new Date(0), id: "test:asr", testing: true };
  } else if (testAlert === "pre-sehri") {
    const fallbackFajr =
      settings && now
        ? prayerDay(settings, now).tomorrow.fajr
        : new Date((now?.getTime() ?? 0) + (adhan.preSehriMinutes || 20) * 60_000);
    candidate = {
      kind: "pre-sehri",
      fajrAt: fallbackFajr,
      minutes: adhan.preSehriMinutes || 20,
      id: "test:pre-sehri",
      testing: true,
    };
  }

  const active = candidate !== null && !dismissed.includes(candidate.id) ? candidate : null;
  const activeId = active?.id ?? null;
  const activeKind = active?.kind ?? null;
  const activeKey = active?.kind === "prayer" ? active.key : null;
  const activeMinutes = active?.kind === "pre-sehri" ? active.minutes : 0;

  // Sound, vibration and notification fire once when an alert banner first appears.
  useEffect(() => {
    if (!activeId || !activeKind) return;

    if (typeof navigator.vibrate === "function") navigator.vibrate([300, 150, 300, 150, 600]);

    if (activeKind === "prayer" && activeKey) {
      const name = nameOf(activeKey);
      if (adhan.notify && "Notification" in window && Notification.permission === "granted") {
        try {
          new Notification(`It is time for ${name.en}`, {
            body: `${name.ur} کا وقت ہو گیا`,
            tag: activeId,
            requireInteraction: false,
          });
        } catch {
          // Some phones only allow notifications from a service worker: the banner still shows.
        }
      }
      const url = adhan.sound ? adhanUrl(activeKey) : null;
      if (url) startAlertAudio(url);
      return () => stopAlertAudio();
    }

    if (activeKind === "pre-sehri") {
      if (adhan.notify && "Notification" in window && Notification.permission === "granted") {
        try {
          new Notification(`Sehri ends in ${activeMinutes} minutes`, {
            body: `سحری ختم ہونے میں ${activeMinutes} منٹ باقی ہیں`,
            tag: activeId,
            requireInteraction: false,
          });
        } catch {
          // Banner still shows.
        }
      }
      if (adhan.sound) playSehriChime();
    }
    return undefined;
    // The settings are read once when the banner appears; changing them mid-call should not restart it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, activeKind, activeKey]);

  if (!active) return null;

  const prayerInfo =
    active.kind === "prayer"
      ? { name: nameOf(active.key), file: adhanUrl(active.key), at: active.at }
      : null;

  return (
    <div
      role="alert"
      className="name-in fixed inset-x-3 top-3 z-[70] mx-auto flex max-w-lg items-center gap-4 rounded-3xl bg-[linear-gradient(135deg,#1b1d52,#3d2f72)] p-4 pe-3 text-[#fff8e6] shadow-[0_24px_60px_-20px_rgba(11,16,38,0.9)] sm:top-5"
    >
      <span className="grid size-14 shrink-0 place-items-center rounded-full bg-[#f5c451] text-[#1c1917]" aria-hidden>
        {prayerInfo ? <BellRingingIcon size={28} weight="fill" /> : <MoonIcon size={28} weight="fill" />}
      </span>
      <div className="min-w-0 flex-1">
        {prayerInfo ? (
          <>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#f5c451]">
              {active.testing ? "Test alert" : "Prayer time"}
            </p>
            <p className="font-display-tight text-2xl font-semibold leading-tight">
              It is time for {prayerInfo.name.en}
            </p>
            <p lang="ur" className="urdu-text text-lg text-white/85">
              {prayerInfo.name.ur} کا وقت ہو گیا
            </p>
            {settings && !active.testing && (
              <p className="text-xs text-white/70">{formatTime(prayerInfo.at, settings.place)}</p>
            )}
            {prayerInfo.file && (playingSound || blocked) && (
              <button
                type="button"
                onClick={() => {
                  if (playingSound) {
                    stopAlertAudio();
                    setPlayingSound(false);
                  } else if (prayerInfo.file) {
                    startAlertAudio(prayerInfo.file);
                  }
                }}
                className="mt-2 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-white/15 px-4 text-sm font-semibold hover:bg-white/25"
              >
                {playingSound ? (
                  <>
                    <SpeakerSlashIcon size={18} aria-hidden /> Mute adhan
                  </>
                ) : (
                  <>
                    <SpeakerHighIcon size={18} aria-hidden /> Play the adhan
                  </>
                )}
              </button>
            )}
          </>
        ) : (
          active.kind === "pre-sehri" && (
            <>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#f5c451]">
                {active.testing ? "Test Sehri reminder" : "Sehri reminder"}
              </p>
              <p className="font-display-tight text-2xl font-semibold leading-tight">
                Sehri ends in {active.minutes} {active.minutes === 1 ? "minute" : "minutes"}
              </p>
              <p lang="ur" className="urdu-text text-lg text-white/85">
                سحری ختم ہونے میں {active.minutes} منٹ باقی ہیں
              </p>
              {settings && !active.testing && (
                <p className="text-xs text-white/70">Fajr begins at {formatTime(active.fajrAt, settings.place)}</p>
              )}
            </>
          )
        )}
      </div>
      <button
        type="button"
        onClick={() => {
          stopAlertAudio();
          if (active.testing) setTestAlert(null);
          else setDismissed((old) => [...old, active.id]);
          setBlocked(false);
        }}
        aria-label="Close the alert"
        className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-white/10 transition hover:bg-white/20 active:scale-90"
      >
        <XIcon size={20} aria-hidden />
      </button>
    </div>
  );
}

/** The settings card on the prayer page */
export function AdhanSettingsCard({ className }: { className?: string }) {
  const adhan = useAdhanSettings();
  // Read the permission from the browser (the server shows "default" so both renders match), and re-read after asking.
  const [, refresh] = useState(0);
  const permission = useSyncExternalStore(noopSubscribe, readPermission, () => "default" as const);
  const update = (next: Partial<AdhanSettings>) => saveAdhan({ ...adhan, ...next });

  const [previewing, setPreviewing] = useState(false);
  const previewRef = useRef<HTMLAudioElement | null>(null);

  function stopPreview() {
    const el = previewRef.current;
    if (el) {
      el.pause();
      el.currentTime = 0;
      previewRef.current = null;
    }
    setPreviewing(false);
  }

  useEffect(() => {
    const off = onOtherPlay("adhan-preview", stopPreview);
    return () => {
      off();
      stopPreview();
    };
  }, []);

  function togglePreview() {
    if (previewing) {
      stopPreview();
      return;
    }
    if (!ADHAN_VOICE) return;
    const audio = new Audio(ADHAN_VOICE.file);
    previewRef.current = audio;
    audio.addEventListener("ended", stopPreview);
    audio.addEventListener("pause", () => {
      if (previewRef.current === audio) setPreviewing(false);
    });
    announcePlay("adhan-preview");
    setPreviewing(true);
    audio.play().catch(() => stopPreview());
  }

  async function askNotifications() {
    if (!("Notification" in window)) return;
    const result = await Notification.requestPermission();
    refresh((n) => n + 1);
    update({ notify: result === "granted" });
  }

  const notificationControl =
    permission === "granted" ? (
      <button
        type="button"
        onClick={() => update({ notify: !adhan.notify })}
        aria-pressed={adhan.notify}
        className={cn(
          "min-h-11 cursor-pointer rounded-full px-4 text-sm font-semibold",
          adhan.notify ? "metal-gold" : "neu-raised-sm neu-press",
        )}
      >
        Notifications {adhan.notify ? "on" : "off"}
      </button>
    ) : permission === "denied" ? (
      <p className="text-sm text-muted">Notifications are blocked in this browser&apos;s settings.</p>
    ) : permission === "unsupported" ? (
      <p className="text-sm text-muted">This browser does not show notifications.</p>
    ) : (
      <button
        type="button"
        onClick={askNotifications}
        className="neu-raised-sm neu-press min-h-11 cursor-pointer rounded-full px-4 text-sm font-semibold"
      >
        Allow notifications
      </button>
    );

  return (
    <section aria-labelledby="adhan-title" className={cn("neu-raised p-5 sm:p-7", className)}>
      <div className="flex items-start gap-3">
        <span className="neu-raised-sm grid size-12 shrink-0 place-items-center text-accent" aria-hidden>
          {adhan.on ? <BellRingingIcon size={24} weight="light" /> : <BellSimpleSlashIcon size={24} weight="light" />}
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="adhan-title" className="font-display-tight text-2xl font-semibold">
            Prayer time alert{" "}
            <span lang="ur" dir="rtl" className="urdu-text text-xl font-normal text-muted">
              اذان کا الرٹ
            </span>
          </h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            When a prayer&apos;s time enters, the app calls you with a banner, a vibration and, if you allow it, a
            notification{ADHAN_VOICE ? " and the adhan" : ""}.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={adhan.on}
          aria-label="Prayer time alert"
          onClick={() => update({ on: !adhan.on })}
          className={cn("relative h-8 w-14 shrink-0 cursor-pointer rounded-full transition", adhan.on ? "bg-accent" : "bg-black/20")}
        >
          <span className={cn("absolute top-1 size-6 rounded-full bg-white shadow transition-all", adhan.on ? "left-7" : "left-1")} />
        </button>
      </div>

      {adhan.on && (
        <div className="mt-5 grid gap-5">
          <div role="group" aria-label="Which prayers" className="flex flex-wrap gap-2">
            {ALERT_PRAYERS.map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={adhan.prayers[key]}
                onClick={() => update({ prayers: { ...adhan.prayers, [key]: !adhan.prayers[key] } })}
                className={cn(
                  "min-h-11 cursor-pointer rounded-full px-4 text-sm font-semibold",
                  adhan.prayers[key] ? "metal-gold" : "neu-raised-sm neu-press",
                )}
              >
                {nameOf(key).en}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            {notificationControl}
            {ADHAN_VOICE && (
              <>
                <button
                  type="button"
                  onClick={() => update({ sound: !adhan.sound })}
                  aria-pressed={adhan.sound}
                  className={cn(
                    "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold",
                    adhan.sound ? "metal-gold" : "neu-raised-sm neu-press",
                  )}
                >
                  <SpeakerHighIcon size={18} aria-hidden /> Adhan sound {adhan.sound ? "on" : "off"}
                </button>
                <button
                  type="button"
                  onClick={togglePreview}
                  aria-pressed={previewing}
                  className="neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold"
                >
                  {previewing ? (
                    <>
                      <StopIcon size={16} weight="fill" aria-hidden /> Stop preview
                    </>
                  ) : (
                    <>
                      <SpeakerHighIcon size={18} aria-hidden /> Preview adhan
                    </>
                  )}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event(ADHAN_TEST_EVENT))}
              className="neu-raised-sm neu-press min-h-11 cursor-pointer rounded-full px-4 text-sm font-semibold"
            >
              Test prayer alert
            </button>
          </div>
        </div>
      )}

      {/* Pre-Sehri reminder (works independently of 5-prayer alerts) */}
      <div className="mt-6 border-t border-line pt-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-semibold">
              <MoonIcon size={18} className="text-accent" aria-hidden />
              <span>Pre-Sehri reminder</span>
              <span lang="ur" dir="rtl" className="urdu-text text-lg font-normal text-muted">
                سحری کا الرٹ
              </span>
            </h3>
            <p className="mt-1 text-sm text-muted">
              A gentle chime and banner before Fajr so you know how many minutes remain for Sehri (not the adhan).
            </p>
          </div>
        </div>

        <div role="radiogroup" aria-label="Pre-Sehri reminder minutes" className="neu-inset mt-3 inline-flex flex-wrap gap-1 p-1">
          {PRE_SEHRI_OPTIONS.map((mins) => (
            <button
              key={mins}
              type="button"
              role="radio"
              aria-checked={adhan.preSehriMinutes === mins}
              onClick={() => update({ preSehriMinutes: mins as PreSehriMinutes })}
              className={cn(
                "min-h-10 cursor-pointer rounded-[0.65rem] px-3.5 text-sm font-semibold",
                adhan.preSehriMinutes === mins ? "neu-raised-sm text-accent" : "text-muted hover:text-text",
              )}
            >
              {mins === 0 ? "Off" : `${mins} min before`}
            </button>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(SEHRI_TEST_EVENT))}
            className="neu-raised-sm neu-press min-h-11 cursor-pointer rounded-full px-4 text-sm font-semibold"
          >
            Test Sehri alert
          </button>
          {!adhan.on && adhan.preSehriMinutes > 0 && notificationControl}
        </div>
      </div>

      <ul className="mt-5 list-disc space-y-1.5 ps-5 text-sm leading-6 text-muted">
        <li>
          The alert works while the app is open or installed and running. A web page cannot wake a closed phone, so keep
          your phone&apos;s own prayer alarm too.
        </li>
        {ADHAN_VOICE && (
          <li>
            Adhan voice: {ADHAN_VOICE.by}. A real person&apos;s voice, never computer speech.
          </li>
        )}
        <li>It uses the place and method you chose above. Nothing about you leaves this device.</li>
      </ul>
    </section>
  );
}
