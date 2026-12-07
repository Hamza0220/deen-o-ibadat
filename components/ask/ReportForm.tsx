"use client";
import { useState } from "react";
import { createReport, LIVE_BACKEND } from "./data";
import { AskNotice, AskPrimaryButton, AskTextarea } from "./AskUI";
import type { ReportTarget } from "./types";

export function ReportForm({ targetType, targetId, onClose }: {
  targetType: ReportTarget;
  targetId: string;
  onClose: () => void;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setMessage("");
    if (!reason.trim() || reason.trim().length > 500) {
      setError("Please add a reason, up to 500 characters.");
      return;
    }
    setBusy(true);
    try {
      await createReport(targetType, targetId, reason.trim());
      setReason("");
      setMessage(LIVE_BACKEND ? "Thank you. Our team will review this." : "This report was saved on this device only. It was not sent to a team.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The report could not be saved. Try again.");
    } finally { setBusy(false); }
  }

  return <div className="mt-3 min-w-0 rounded-xl border border-[var(--border,#E6E1D6)] bg-[var(--bg,#FAF7F0)] p-4">
    <form onSubmit={(event) => void submit(event)} noValidate className="space-y-3">
      <AskTextarea label="What should be reviewed?" value={reason} onChange={(event) => setReason(event.target.value)} rows={3} maxLength={500} counter={`${reason.length}/500`} />
      {error && <AskNotice tone="warning">{error}</AskNotice>}
      {message && <AskNotice tone="success">{message}</AskNotice>}
      <div className="flex flex-wrap gap-2"><AskPrimaryButton type="submit" disabled={busy}>{busy ? "Saving…" : "Send report"}</AskPrimaryButton><button type="button" onClick={onClose} className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent,#946714)]">Close</button></div>
      <p className="text-xs leading-5 text-[var(--muted,#5B6070)]">{LIVE_BACKEND ? "Reports go to our small review team. Please do not include personal details." : "Demo only: reports are stored locally and are not sent to a team."}</p>
    </form>
  </div>;
}
