"use client";
import { useState } from "react";
import { createQuestion, LIVE_BACKEND } from "./data";
import { AskInput, AskNotice, AskPrimaryButton, AskTextarea } from "./AskUI";
import type { AskInput as AskInputValue } from "./types";

const EMPTY_QUESTION: AskInputValue = { body: "", first_name: null, night: null };
const FIRST_NAME_PATTERN = /^\p{L}+(?:[-'’]\p{L}+)*$/u;

export function AskForm({ onSent }: { onSent: () => void }) {
  const [body, setBody] = useState("");
  const [firstName, setFirstName] = useState("");
  const [night, setNight] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setSent(false);
    const normalizedBody = body.trim();
    const normalizedName = firstName.trim();
    if (normalizedBody.length < 10 || normalizedBody.length > 500) {
      setError("Question must be between 10 and 500 characters.");
      return;
    }
    if (normalizedName.length > 40) {
      setError("First name must be 40 characters or fewer.");
      return;
    }
    if (normalizedName && !FIRST_NAME_PATTERN.test(normalizedName)) {
      setError("Use one first name only. Letters, a hyphen, or an apostrophe are allowed; no spaces or contact details.");
      return;
    }
    const parsedNight = night.trim() ? Number(night) : null;
    if (parsedNight !== null && (!Number.isInteger(parsedNight) || parsedNight < 1 || parsedNight > 30)) {
      setError("Night must be a whole number from 1 to 30.");
      return;
    }
    setBusy(true);
    try {
      await createQuestion({ ...EMPTY_QUESTION, body: normalizedBody, first_name: normalizedName || null, night: parsedNight });
      setBody(""); setFirstName(""); setNight(""); setSent(true);
      onSent();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Your question could not be saved. Please try again.");
    } finally { setBusy(false); }
  }

  return <form onSubmit={(event) => void submit(event)} noValidate className="space-y-4">
    {sent && <AskNotice tone="success">Your question was sent. Answers appear below when a teacher replies.</AskNotice>}
    <AskTextarea label="Your question" hint="Please keep it clear and avoid sharing private contact details." value={body} onChange={(event) => setBody(event.target.value)} rows={5} maxLength={500} counter={`${body.length}/500`} />
    <div className="grid gap-4 sm:grid-cols-2">
      <AskInput label="First name (optional)" hint="One first name only." value={firstName} onChange={(event) => setFirstName(event.target.value)} maxLength={40} counter={`${firstName.length}/40`} autoComplete="given-name" />
      <AskInput label="About night (optional)" type="number" min={1} max={30} placeholder="1–30" value={night} onChange={(event) => setNight(event.target.value)} hint="Add a night number if it helps explain your question." />
    </div>
    {error && <AskNotice tone="warning">{error}</AskNotice>}
    <AskPrimaryButton type="submit" disabled={busy}>{busy ? "Sending…" : "Send question"}</AskPrimaryButton>
    <p className="text-xs leading-5 text-[var(--muted,#5B6070)]">{LIVE_BACKEND ? "Your question is visible to volunteer teachers. It appears publicly only once a teacher answers it." : "Sample data · This demo saves questions on this device only."}</p>
  </form>;
}
