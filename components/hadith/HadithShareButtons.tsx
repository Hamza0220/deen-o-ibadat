"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon, ShareNetworkIcon } from "@phosphor-icons/react";
import { readTranslation } from "@/lib/theme";

/**
 * Copy and Share buttons for a hadith card. Shares the unaltered Arabic text,
 * the active translation (Urdu or English), exact collection + hadith number
 * (+ scholar grading when provided), and the sunnah.com source URL.
 */
export function HadithShareButtons({
  collection,
  number,
  book,
  arabic,
  urdu,
  english,
  url,
  grades,
}: {
  collection: string;
  number: number;
  book?: string;
  arabic: string;
  urdu: string;
  english: string;
  url: string;
  grades?: { name: string; grade: string }[];
}) {
  const [copied, setCopied] = useState(false);

  function buildShareData() {
    const lang = readTranslation();
    const translation = lang === "en" ? english || urdu : urdu || english;
    const reference = book ? `${collection} ${number} (Book of ${book})` : `${collection} ${number}`;
    const grading =
      grades && grades.length > 0 ? ` · Grading: ${grades.map((g) => `${g.name}: ${g.grade}`).join(", ")}` : "";
    const parts = [arabic.trim(), translation.trim(), `— ${reference}${grading}`, url].filter(Boolean);
    return {
      title: `${collection} ${number} · Deen o Ibadat`,
      text: parts.join("\n\n"),
      url,
    };
  }

  async function copyHadith() {
    const { text } = buildShareData();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked or unavailable.
    }
  }

  async function shareHadith() {
    const data = buildShareData();
    if (typeof navigator.share === "function") {
      try {
        await navigator.share(data);
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    await copyHadith();
  }

  const labelRef = `${collection} ${number}`;

  return (
    <>
      <button
        type="button"
        onClick={() => void copyHadith()}
        aria-label={`Copy ${labelRef}`}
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
        onClick={() => void shareHadith()}
        aria-label={`Share ${labelRef}`}
        className="neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-muted hover:text-text"
      >
        <ShareNetworkIcon size={15} aria-hidden />
        <span>Share</span>
      </button>
    </>
  );
}
