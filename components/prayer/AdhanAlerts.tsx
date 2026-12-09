"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { BellRingingIcon, BellSimpleSlashIcon, SpeakerHighIcon, XIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import {
  ADHAN_TEST_EVENT,
  ADHAN_VOICE,
  ALERT_PRAYERS,
  ALERT_WINDOW_MS,
  adhanUrl,
  parseAdhan,
  readAdhanRaw,
  saveAdhan,
  subscribeAdhan,
  type AdhanSettings,
  type AlertPrayer,
} from "@/lib/adhan";
import { PRAYERS, formatTime, prayerDay } from "@/lib/prayer";
import { useNow, usePrayerSettings } from "./hooks";

/**
 * The prayer-time alert. While the app is open (or installed and running), when a prayer's time enters it shows a
 * banner, vibrates the phone, shows a notification if the reader allowed it, and plays the adhan if a recording
 * has been added (lib/adhan.ts). A web page cannot wake a closed phone, so the settings card says so plainly.
 */

function useAdhanSettings(): AdhanSettings {
  const raw = useSyncExternalStore(subscribeAdhan, readAdhanRaw, () => "");
  return useMemo(() => parseAdhan(raw), [raw]);
}

const noopSubscribe = () => () => {};
const readPermission = (): NotificationPermission | "unsupported" =>
  "Notification" in window ? Notification.permission : "unsupported";

const nameOf = (key: AlertPrayer) => PRAYERS.find((p) => p.key === key) ?? PRAYERS[0];

/** Mounted once in the app shell. Draws nothing unless a prayer's time has just entered (or the test button). */
export function AdhanAlerts() {
  const adhan = useAdhanSettings();
  const settings = usePrayerSettings();
  const now = useNow();
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [blocked, setBlocked] = useState(false);
  const [test, setTest] = useState<AlertPrayer | null>(null);

  // The test button on the prayer page
  useEffect(() => {
    const onTest = () => setTest((old) => (old ? null : "asr"));
    window.addEventListener(ADHAN_TEST_EVENT, onTest);
    return () => window.removeEventListener(ADHAN_TEST_EVENT, onTest);
  }, []);

  // Which prayer's time has just entered: derived from the clock, never stored
  let live: { key: AlertPrayer; at: Date; id: string } | null = null;
  if (adhan.on && settings && now) {
    const day = prayerDay(settings, now).today;
    for (const key of ALERT_PRAYERS) {
      const at = day[key];
      const since = now.getTime() - at.getTime();
      if (adhan.prayers[key] && since >= 0 && since < ALERT_WINDOW_MS) {
        live = { key, at, id: `${at.toISOString()}:${key}` };
        break;
      }
    }
  }
  const active = test ? { key: test, at: now ?? new Date(0), id: `test:${test}` } : live;
  const visible = active !== null && !dismissed.includes(active.id);
  const activeId = visible ? active.id : null;
  const activeKey = visible ? active.key : null;
  const testing = active?.id.startsWith("test:") ?? false;

  // Sound, vibration and notification fire once per prayer, when the banner first appears
  useEffect(() => {
    if (!activeId || !activeKey) return;
    const name = nameOf(activeKey);
    if (typeof navigator.vibrate === "function") navigator.vibrate([300, 150, 300, 150, 600]);
    if (adhan.notify && "Notification" in window && Notification.permission === "granted") {
      try {
        new Notification(`It is time for ${name.en}`, { body: `${name.ur} کا وقت ہو گیا`, tag: activeId, requireInteraction: false });
      } catch {
        // Some phones only allow notifications from a service worker: the banner still shows.
      }
    }
    const url = adhan.sound ? adhanUrl(activeKey) : null;
    if (!url) return;
    const audio = new Audio(url);
    audio.play().catch(() => setBlocked(true));
    return () => audio.pause();
    // The settings are read once when the banner appears; changing them mid-call should not restart it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, activeKey]);

  if (!visible || !active) return null;
  const name = nameOf(active.key);
  return (
    <div
      role="alert"
      className="name-in fixed inset-x-3 top-3 z-[70] mx-auto flex max-w-lg items-center gap-4 rounded-3xl bg-[linear-gradient(135deg,#1b1d52,#3d2f72)] p-4 pe-3 text-[#fff8e6] shadow-[0_24px_60px_-20px_rgba(11,16,38,0.9)] sm:top-5"
    >
      <span className="grid size-14 shrink-0 place-items-center rounded-full bg-[#f5c451] text-[#1c1917]" aria-hidden>
        <BellRingingIcon size={28} weight="fill" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#f5c451]">
          {testing ? "Test alert" : "Prayer time"}
        </p>
        <p className="font-display-tight text-2xl font-semibold leading-tight">It is time for {name.en}</p>
        <p lang="ur" className="urdu-text text-lg text-white/85">
          {name.ur} کا وقت ہو گیا
        </p>
        {settings && !testing && <p className="text-xs text-white/70">{formatTime(active.at, settings.place)}</p>}
        {blocked && adhanUrl(active.key) && (
          <button
            type="button"
            onClick={() => {
              const url = adhanUrl(active.key);
              if (url) new Audio(url).play().then(() => setBlocked(false)).catch(() => {});
            }}
            className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-full bg-white/15 px-4 text-sm font-semibold"
          >
            <SpeakerHighIcon size={18} aria-hidden /> Play the adhan
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={() => {
          if (testing) setTest(null);
          else setDismissed((old) => [...old, active.id]);
          setBlocked(false);
        }}
        aria-label="Close the alert"
        className="grid size-11 shrink-0 place-items-center rounded-full bg-white/10 transition hover:bg-white/20 active:scale-90"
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

  async function askNotifications() {
    if (!("Notification" in window)) return;
    const result = await Notification.requestPermission();
    refresh((n) => n + 1);
    update({ notify: result === "granted" });
  }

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
          className={cn("relative h-8 w-14 shrink-0 rounded-full transition", adhan.on ? "bg-accent" : "bg-black/20")}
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
                className={cn("min-h-11 rounded-full px-4 text-sm font-semibold", adhan.prayers[key] ? "metal-gold" : "neu-raised-sm neu-press")}
              >
                {nameOf(key).en}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            {permission === "granted" ? (
              <button type="button" onClick={() => update({ notify: !adhan.notify })} aria-pressed={adhan.notify} className={cn("min-h-11 rounded-full px-4 text-sm font-semibold", adhan.notify ? "metal-gold" : "neu-raised-sm neu-press")}>
                Notifications {adhan.notify ? "on" : "off"}
              </button>
            ) : permission === "denied" ? (
              <p className="text-sm text-muted">Notifications are blocked in this browser&apos;s settings.</p>
            ) : permission === "unsupported" ? (
              <p className="text-sm text-muted">This browser does not show notifications.</p>
            ) : (
              <button type="button" onClick={askNotifications} className="neu-raised-sm neu-press min-h-11 rounded-full px-4 text-sm font-semibold">
                Allow notifications
              </button>
            )}
            {ADHAN_VOICE && (
              <button type="button" onClick={() => update({ sound: !adhan.sound })} aria-pressed={adhan.sound} className={cn("inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold", adhan.sound ? "metal-gold" : "neu-raised-sm neu-press")}>
                <SpeakerHighIcon size={18} aria-hidden /> Adhan sound {adhan.sound ? "on" : "off"}
              </button>
            )}
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event(ADHAN_TEST_EVENT))}
              className="neu-raised-sm neu-press min-h-11 rounded-full px-4 text-sm font-semibold"
            >
              Test the alert
            </button>
          </div>
        </div>
      )}

      <ul className="mt-5 list-disc space-y-1.5 ps-5 text-sm leading-6 text-muted">
        <li>The alert works while the app is open or installed and running. A web page cannot wake a closed phone, so keep your phone&apos;s own prayer alarm too.</li>
        {!ADHAN_VOICE && (
          <li>
            A recorded adhan will play here when a recording we are free to share is added; no computer voice is ever
            used.
          </li>
        )}
        <li>It uses the place and method you chose above. Nothing about you leaves this device.</li>
      </ul>
    </section>
  );
}
