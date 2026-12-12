"use client";

import { useRef, useState } from "react";
import { CheckIcon, DownloadSimpleIcon, UploadSimpleIcon } from "@phosphor-icons/react";

const PREFIX = "dio:";
const KEY_PATTERN = /^dio:[A-Za-z0-9:_-]{1,120}$/;
const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_KEYS = 500;
const MAX_VALUE_CHARS = 250_000;

type BackupPayload = {
  app: "deen-o-ibadat";
  version: 1;
  exportedAt?: string;
  data: Record<string, string>;
};

type StagedRestore = {
  entries: [string, string][];
  dateLabel: string | null;
};

function collectDeviceEntries(): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i);
    if (!key || !key.startsWith(PREFIX)) continue;
    const val = window.localStorage.getItem(key);
    if (typeof val === "string") out[key] = val;
  }
  return out;
}

/**
 * Local JSON export & import for all `dio:*` device records (bookmarks, khatam,
 * fasts, missed fasts, tasbeeh, prayer settings, family profiles, Noor World stickers).
 * Nothing is ever uploaded to a server.
 */
export function BackupDeviceData() {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [status, setStatus] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [staged, setStaged] = useState<StagedRestore | null>(null);
  const [restored, setRestored] = useState(false);

  function downloadBackup() {
    setError("");
    setStatus("");
    try {
      const data = collectDeviceEntries();
      const count = Object.keys(data).length;
      if (count === 0) {
        setStatus("Nothing is saved on this device yet to back up.");
        return;
      }
      const isoDate = new Date().toISOString().slice(0, 10);
      const payload: BackupPayload = {
        app: "deen-o-ibadat",
        version: 1,
        exportedAt: new Date().toISOString(),
        data,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `deen-o-ibadat-backup-${isoDate}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus(`Backup downloaded (${count} saved ${count === 1 ? "item" : "items"}). Keep this file private.`);
    } catch {
      setError("Could not create the backup file in this browser.");
    }
  }

  async function onPickFile(event: React.ChangeEvent<HTMLInputElement>) {
    setError("");
    setStatus("");
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (file.size > MAX_FILE_BYTES) {
      setError("That file is too large (maximum 2 MB).");
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      setError("That file is not a valid Deen o Ibadat JSON backup.");
      return;
    }

    if (!parsed || typeof parsed !== "object") {
      setError("That backup file could not be read.");
      return;
    }

    const candidate = parsed as Partial<BackupPayload>;
    if (
      candidate.app !== "deen-o-ibadat" ||
      candidate.version !== 1 ||
      !candidate.data ||
      typeof candidate.data !== "object" ||
      Array.isArray(candidate.data)
    ) {
      setError("This file does not look like a Deen o Ibadat backup.");
      return;
    }

    const rawEntries = Object.entries(candidate.data);
    if (rawEntries.length === 0 || rawEntries.length > MAX_KEYS) {
      setError(rawEntries.length === 0 ? "This backup file has no saved items." : "This backup file has too many keys.");
      return;
    }

    const validEntries: [string, string][] = [];
    for (const [k, v] of rawEntries) {
      if (!KEY_PATTERN.test(k) || typeof v !== "string" || v.length > MAX_VALUE_CHARS) {
        setError("This backup file contains unrecognised or corrupted entries.");
        return;
      }
      validEntries.push([k, v]);
    }

    let dateLabel: string | null = null;
    if (typeof candidate.exportedAt === "string") {
      const d = new Date(candidate.exportedAt);
      if (!Number.isNaN(d.getTime())) {
        dateLabel = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
      }
    }

    setStaged({ entries: validEntries, dateLabel });
  }

  function applyRestore() {
    if (!staged) return;
    setError("");
    try {
      const existing: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key?.startsWith(PREFIX)) existing.push(key);
      }
      existing.forEach((key) => window.localStorage.removeItem(key));
      for (const [k, v] of staged.entries) {
        window.localStorage.setItem(k, v);
      }
      setStaged(null);
      setRestored(true);
      window.setTimeout(() => window.location.reload(), 800);
    } catch {
      setError("This browser could not write the backup data (storage may be full or blocked).");
    }
  }

  if (restored) {
    return (
      <p role="status" className="mt-4 flex items-center gap-1.5 text-sm font-semibold text-accent">
        <CheckIcon size={16} weight="bold" aria-hidden />
        Backup restored. Reloading…
      </p>
    );
  }

  return (
    <div className="mt-4">
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        onChange={(e) => void onPickFile(e)}
        className="sr-only"
        aria-label="Choose backup JSON file"
      />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={downloadBackup}
          className="neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold"
        >
          <DownloadSimpleIcon size={16} aria-hidden />
          Download backup
        </button>

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold"
        >
          <UploadSimpleIcon size={16} aria-hidden />
          Restore backup
        </button>
      </div>

      {staged && (
        <div role="alertdialog" aria-labelledby="restore-confirm" className="neu-inset mt-4 p-4">
          <p id="restore-confirm" className="text-sm leading-6">
            Restore <span className="font-semibold text-accent">{staged.entries.length}</span> saved{" "}
            {staged.entries.length === 1 ? "item" : "items"}
            {staged.dateLabel ? ` (from ${staged.dateLabel})` : ""}? This replaces the settings, bookmarks and records
            currently saved in this browser.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={applyRestore}
              className="metal-gold inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold"
            >
              Yes, restore backup
            </button>
            <button
              type="button"
              onClick={() => setStaged(null)}
              autoFocus
              className="neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm font-semibold"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {status && (
        <p role="status" className="mt-3 text-xs font-semibold text-accent">
          {status}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-xs font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
