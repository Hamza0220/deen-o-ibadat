"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookOpenTextIcon, CheckCircleIcon, CloudArrowDownIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import {
  QURAN_PACK_EVENT,
  downloadOfflineQuranPack,
  isOfflineQuranPackCached,
} from "@/lib/quran/offline-client";

/**
 * Shows whether the full 114-Surah / 30-Para Offline Quran Pack is saved on
 * this device, and lets the reader save or refresh it in one tap (~1.2 MB).
 */
export function OfflineQuranCard({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const check = () => {
      void isOfflineQuranPackCached().then((ok) => {
        if (active && ok) setReady(true);
      });
    };
    check();
    window.addEventListener(QURAN_PACK_EVENT, check);
    return () => {
      active = false;
      window.removeEventListener(QURAN_PACK_EVENT, check);
    };
  }, []);

  async function savePack() {
    setBusy(true);
    setError("");
    setProgress("1/7");
    try {
      await downloadOfflineQuranPack((done, total) => {
        setProgress(`${done}/${total}`);
      });
      setReady(true);
    } catch {
      setError("Could not download right now. Please check your internet connection and try again.");
    } finally {
      setBusy(false);
      setProgress("");
    }
  }

  if (compact) {
    return (
      <div className={cn("neu-inset rounded-2xl p-3.5 text-xs", className)}>
        {ready ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 font-semibold text-accent">
              <CheckCircleIcon size={16} weight="fill" className="shrink-0" aria-hidden />
              <span>Full Quran saved for offline reading (114 Surahs · 30 Paras · Arabic, Urdu &amp; English)</span>
            </p>
            <Link href="/quran/offline" className="font-semibold text-accent underline underline-offset-4">
              Open offline reader
            </Link>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-muted">
              Save the entire Quran (~1.2 MB) so you can read all 114 Surahs &amp; 30 Paras without internet.
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={() => void savePack()}
              className="neu-raised-sm neu-press inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 font-semibold text-accent disabled:opacity-60"
            >
              <CloudArrowDownIcon size={15} weight="bold" aria-hidden />
              {busy ? `Saving ${progress}…` : "Save Quran offline"}
            </button>
          </div>
        )}
        {error && <p className="mt-1.5 font-semibold text-danger">{error}</p>}
      </div>
    );
  }

  return (
    <section aria-label="Offline Quran reading" className={cn("neu-raised p-5", className)}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-sm font-semibold">
            {ready ? (
              <CheckCircleIcon size={19} weight="fill" className="shrink-0 text-accent" aria-hidden />
            ) : (
              <CloudArrowDownIcon size={19} weight="duotone" className="shrink-0 text-accent" aria-hidden />
            )}
            <span data-tr-lang="en">
              {ready ? "Offline Quran ready on this device" : "Read the entire Quran offline"}
            </span>
            <span data-tr-lang="ur" lang="ur" className="urdu-text">
              {ready ? "مکمل قرآن آف لائن پڑھنے کے لیے محفوظ ہے" : "مکمل قرآن آف لائن پڑھنے کے لیے محفوظ کریں"}
            </span>
          </p>
          <p className="mt-1 text-xs leading-5 text-muted">
            {ready
              ? "All 114 Surahs, 30 Paras, Mushaf page divisions, and Urdu & English translations work without internet (auto-refreshes every 7 days)."
              : "Downloads all 114 Surahs and 30 Paras (~1.2 MB) in IndoPak Nastaleeq and Uthmani script with Urdu & English translations."}
          </p>
          {error && <p className="mt-1.5 text-xs font-semibold text-danger">{error}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {ready ? (
            <Link
              href="/quran/offline"
              className="neu-raised-sm neu-press inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-xs font-semibold text-accent"
            >
              <BookOpenTextIcon size={16} aria-hidden />
              Offline reader
            </Link>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => void savePack()}
              className="metal-gold inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-5 text-xs font-semibold disabled:opacity-60"
            >
              <CloudArrowDownIcon size={17} weight="bold" aria-hidden />
              {busy ? `Downloading ${progress}…` : "Download for offline (~1.2 MB)"}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
