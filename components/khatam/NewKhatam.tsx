"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircleIcon, CopyIcon, ShareNetworkIcon } from "@phosphor-icons/react";
import { InlineNotice, Panel, PrimaryButton, SecondaryButton, TextInput } from "@/components/iftar/IftarUI";
import { apiFetch, jsonBody } from "@/lib/api-client";
import { rememberCircle, type KhatamCircle } from "@/lib/khatam";

/**
 * Start a family khatam: a name for it and (optionally) your first name. The key that lets you manage it is kept
 * on this device, and shown once as a private "manager link" for your other devices.
 */
export function NewKhatam() {
  const [title, setTitle] = useState("");
  const [name, setName] = useState("");
  const [adult, setAdult] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<{ circle: KhatamCircle; token: string } | null>(null);
  const [copied, setCopied] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!adult) return setError("Please confirm that you are an adult.");
    setBusy(true);
    try {
      const result = await apiFetch<{ circle: KhatamCircle; token: string }>("/api/khatam", {
        method: "POST",
        body: jsonBody({ title, first_name: name, adult: true }),
      });
      rememberCircle(result.circle.id, result.circle.title, { admin: result.token });
      setCreated(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(`${label} copied.`);
    } catch {
      setCopied("Copying did not work here. Please select the link and copy it.");
    }
  }

  if (created) {
    const origin = typeof window === "undefined" ? "" : window.location.origin;
    const publicUrl = `${origin}/khatam/${created.circle.id}`;
    const managerUrl = `${publicUrl}?key=${encodeURIComponent(created.token)}`;
    return (
      <Panel className="grid gap-5">
        <p className="flex items-center gap-2 text-lg font-semibold">
          <CheckCircleIcon size={28} weight="fill" className="text-success" aria-hidden />
          Your khatam is ready
        </p>
        <div>
          <p className="text-sm font-semibold">Share this link with your family</p>
          <p className="neu-inset mt-2 break-all p-3 text-sm">{publicUrl}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <SecondaryButton type="button" onClick={() => copy(publicUrl, "Link")}>
              <CopyIcon size={18} className="me-2" aria-hidden /> Copy link
            </SecondaryButton>
            <SecondaryButton
              type="button"
              onClick={() => {
                if (navigator.share) void navigator.share({ title: created.circle.title, url: publicUrl }).catch(() => undefined);
                else void copy(publicUrl, "Link");
              }}
            >
              <ShareNetworkIcon size={18} className="me-2" aria-hidden /> Share
            </SecondaryButton>
          </div>
        </div>
        <InlineNotice tone="warning">
          <strong>Your manager link (keep it private).</strong> This device already remembers it. Save it to manage the
          khatam from another phone: freeing a juz, starting the next khatam, or closing it.
          <span className="mt-2 block break-all font-mono text-xs">{managerUrl}</span>
          <button
            type="button"
            onClick={() => copy(managerUrl, "Manager link")}
            className="mt-2 min-h-11 font-semibold underline underline-offset-4"
          >
            Copy manager link
          </button>
        </InlineNotice>
        <p aria-live="polite" className="text-sm text-muted">
          {copied}
        </p>
        <Link
          href={`/khatam/${created.circle.id}`}
          className="metal-gold inline-flex min-h-12 w-fit items-center rounded-[var(--radius-control)] px-5 font-semibold"
        >
          Open the khatam
        </Link>
      </Panel>
    );
  }

  return (
    <Panel>
      <form onSubmit={submit} className="grid gap-5" noValidate>
        <TextInput
          label="Name of the khatam"
          placeholder="e.g. Our family khatam, Ramadan 1448"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={60}
          required
          hint="Everyone with the link sees this name."
          counter={`${title.trim().length} / 60`}
        />
        <TextInput
          label="Your first name (optional)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={40}
          autoComplete="given-name"
          hint="One first name only, shown as the person who started it. No surname or contact details."
        />
        <label className="flex min-h-11 items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={adult}
            onChange={(e) => setAdult(e.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-[var(--accent)]"
          />
          I am an adult. Family khatam links are for grown-ups; children read with the family offline.
        </label>
        {error && <InlineNotice tone="warning">{error}</InlineNotice>}
        <PrimaryButton type="submit" disabled={busy} className="w-full sm:w-fit">
          {busy ? "Starting…" : "Start the khatam"}
        </PrimaryButton>
      </form>
    </Panel>
  );
}
