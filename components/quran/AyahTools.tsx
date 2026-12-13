"use client";

import { useEffect, useState } from "react";
import { CheckIcon, CopyIcon, FlagIcon, ShareNetworkIcon, XIcon } from "@phosphor-icons/react";
import { apiFetch, jsonBody } from "@/lib/api-client";
import { cn } from "@/lib/cn";
import type { Tafsir } from "@/lib/quran/tonight";
import { LIVE_BACKEND } from "@/lib/supabase/browser";
import { readTranslation } from "@/lib/theme";
import { SourceText } from "./SourceText";

type TafsirPayload = { key: string; en: Tafsir | null; ur: Tafsir | null };

const TRANSLATION_NAMES = {
  en: "Saheeh International",
  ur: "Fatah Muhammad Jalandhari",
} as const;

const LOCAL_REPORTS_KEY = "dio:v1:ayah-reports";
const tafsirCache = new Map<string, Promise<TafsirPayload>>();

export function loadTafsir(key: string): Promise<TafsirPayload> {
  let request = tafsirCache.get(key);
  if (!request) {
    request = fetch(`/api/quran/tafsir?key=${encodeURIComponent(key)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        return (await res.json()) as TafsirPayload;
      })
      .catch((error: unknown) => {
        tafsirCache.delete(key);
        throw error;
      });
    tafsirCache.set(key, request);
  }
  return request;
}

/** Shows English and Urdu tafsir for a single ayah from Quran Foundation, unaltered. */
export function AyahTafsirPanel({ ayahKey, compact = false }: { ayahKey: string; compact?: boolean }) {
  const [state, setState] = useState<{ key: string; data?: TafsirPayload; error?: boolean } | null>(null);
  const current = state?.key === ayahKey ? state : null;

  useEffect(() => {
    let cancelled = false;
    loadTafsir(ayahKey)
      .then((data) => {
        if (!cancelled) setState({ key: ayahKey, data });
      })
      .catch(() => {
        if (!cancelled) setState({ key: ayahKey, error: true });
      });
    return () => {
      cancelled = true;
    };
  }, [ayahKey]);

  if (!current) {
    return (
      <div className="neu-inset mt-3 space-y-2 p-4" aria-busy="true" aria-label="Loading tafsir">
        <div className="h-4 w-2/3 rounded bg-muted/15 motion-safe:animate-pulse" />
        <div className="h-4 w-full rounded bg-muted/15 motion-safe:animate-pulse" />
        <div className="h-4 w-5/6 rounded bg-muted/15 motion-safe:animate-pulse" />
      </div>
    );
  }

  if (current.error) {
    return (
      <p className="neu-inset mt-3 p-4 text-sm text-muted">
        Tafsir could not be loaded right now. Please check your connection and try again.
      </p>
    );
  }

  const en = current.data?.en ?? null;
  const ur = current.data?.ur ?? null;

  if (!en && !ur) {
    return (
      <p className="neu-inset mt-3 p-4 text-sm text-muted">
        No tafsir is available for this ayah in this source.
      </p>
    );
  }

  const renderRange = (t: Tafsir) =>
    t.keys.length > 1 ? (
      <p className="mb-2 text-xs font-semibold text-accent">
        Explains ayat {t.keys[0]} – {t.keys[t.keys.length - 1]}
      </p>
    ) : null;

  const renderSource = (t: Tafsir) => (
    <p className="mt-3 text-xs text-muted">Source: {t.name}, via Quran Foundation. Shown unaltered.</p>
  );

  const urBlock = ur ?? en;
  const enBlock = en ?? ur;

  return (
    <div className="neu-inset mt-3 p-4 text-sm">
      <div className={cn(compact && "max-h-[36vh] overflow-y-auto overscroll-contain pr-1")}>
        {urBlock && (
          <div data-tr-lang="ur">
            {renderRange(urBlock)}
            <SourceText blocks={urBlock.blocks} lang={ur ? "ur" : "en"} />
            {renderSource(urBlock)}
          </div>
        )}
        {enBlock && (
          <div data-tr-lang="en">
            {renderRange(enBlock)}
            <SourceText blocks={enBlock.blocks} lang={en ? "en" : "ur"} />
            {renderSource(enBlock)}
          </div>
        )}
      </div>
    </div>
  );
}

/** Copy and Share buttons for an individual ayah with unaltered Arabic, translation, and citation. */
export function CopyShareAyahButtons({
  ayahKey,
  surahName,
  arabic,
  en,
  ur,
  sharePath,
}: {
  ayahKey: string;
  surahName: string;
  arabic?: string;
  en: string;
  ur: string;
  sharePath: string;
}) {
  const [copied, setCopied] = useState(false);

  function buildShareData() {
    const lang = readTranslation();
    const translation = lang === "en" ? en || ur : ur || en;
    const usedLang: "en" | "ur" = lang === "en" ? (en ? "en" : "ur") : ur ? "ur" : "en";
    const url = `${window.location.origin}${sharePath}`;
    const hasSurah = Boolean(surahName && surahName !== "Quran");
    const titleLabel = hasSurah ? `${surahName} (${ayahKey})` : `Quran ${ayahKey}`;
    const citation = hasSurah
      ? `— Quran, ${surahName} (${ayahKey}) · Translation: ${TRANSLATION_NAMES[usedLang]}`
      : `— Quran ${ayahKey} · Translation: ${TRANSLATION_NAMES[usedLang]}`;
    const parts = [
      arabic?.trim() || "",
      translation?.trim() || "",
      citation,
      url,
    ].filter(Boolean);
    return {
      title: `${titleLabel} · Deen o Ibadat`,
      text: parts.join("\n\n"),
      url,
    };
  }

  async function copyAyah() {
    const { text } = buildShareData();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked or unavailable.
    }
  }

  async function shareAyah() {
    const data = buildShareData();
    if (typeof navigator.share === "function") {
      try {
        await navigator.share(data);
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    await copyAyah();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void copyAyah()}
        aria-label={`Copy ayah ${ayahKey}`}
        className="neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-muted hover:text-text"
      >
        {copied ? (
          <>
            <CheckIcon size={15} weight="bold" className="text-accent" aria-hidden />
            <span className="text-accent">Copied</span>
          </>
        ) : (
          <>
            <CopyIcon size={15} aria-hidden />
            <span>Copy</span>
          </>
        )}
      </button>
      <button
        type="button"
        onClick={() => void shareAyah()}
        aria-label={`Share ayah ${ayahKey}`}
        className="neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-muted hover:text-text"
      >
        <ShareNetworkIcon size={15} aria-hidden />
        <span>Share</span>
      </button>
    </>
  );
}

/** Inline report form for reporting an issue on a specific ayah. */
export function AyahReportPanel({ ayahKey, onClose }: { ayahKey: string; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    const trimmed = reason.trim();
    if (!trimmed || trimmed.length > 500) {
      setError("Please add a short reason (up to 500 characters).");
      return;
    }

    setBusy(true);
    try {
      if (LIVE_BACKEND) {
        await apiFetch("/api/report", {
          method: "POST",
          body: jsonBody({ target_type: "ayah", target_id: ayahKey, reason: trimmed }),
        });
        setReason("");
        setMessage("Thank you. Our team will review this ayah report.");
      } else {
        try {
          const existing = JSON.parse(window.localStorage.getItem(LOCAL_REPORTS_KEY) ?? "[]") as unknown[];
          const next = [
            { target_type: "ayah", target_id: ayahKey, reason: trimmed, created_at: new Date().toISOString() },
            ...(Array.isArray(existing) ? existing : []),
          ].slice(0, 50);
          window.localStorage.setItem(LOCAL_REPORTS_KEY, JSON.stringify(next));
        } catch {
          // Storage blocked: still confirm receipt in local mode.
        }
        setReason("");
        setMessage("Thank you. Saved on this device (local demo mode).");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The report could not be saved. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="neu-inset mt-3 p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-accent">
          <FlagIcon size={14} weight="fill" aria-hidden />
          Report an issue with ayah {ayahKey}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close report form"
          className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full text-muted hover:text-text"
        >
          <XIcon size={16} weight="bold" aria-hidden />
        </button>
      </div>
      <form onSubmit={(event) => void submit(event)} noValidate className="space-y-3">
        <label className="block text-xs font-semibold text-muted" htmlFor={`report-${ayahKey}`}>
          What needs checking? (Arabic script, translation, or audio)
        </label>
        <textarea
          id={`report-${ayahKey}`}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={2}
          maxLength={500}
          placeholder="Describe what looks incorrect..."
          className="neu-raised-sm w-full min-w-0 rounded-xl px-3.5 py-2.5 text-sm leading-6 text-text placeholder:text-muted/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-muted">{reason.length}/500</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="metal-gold inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-xs font-semibold disabled:opacity-60"
            >
              {busy ? "Sending…" : "Send report"}
            </button>
          </div>
        </div>
        {error && (
          <p role="alert" className="text-xs font-semibold text-danger">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="text-xs font-semibold text-accent">
            {message}
          </p>
        )}
      </form>
    </div>
  );
}
