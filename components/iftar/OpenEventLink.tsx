"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { InlineNotice, PrimaryButton, TextInput } from "./IftarUI";

export function OpenEventLink() {
  const router = useRouter();
  const [link, setLink] = useState("");
  const [error, setError] = useState("");

  function open(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      const url = new URL(link.trim(), window.location.origin);
      const match = url.pathname.match(/^\/iftar\/([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\/?$/i);
      if (!["https:", "http:"].includes(url.protocol) || !match) {
        throw new Error("Paste a public iftar link ending in /iftar/event-id.");
      }
      // Only navigate within this app, never to an external pasted origin.
      router.push(`/iftar/${match[1]}`);
    } catch (cause) {
      setError(cause instanceof Error && cause.message.startsWith("Paste")
        ? cause.message
        : "Paste a valid public iftar link.");
    }
  }

  return <form onSubmit={open} noValidate className="mt-5 space-y-3">
    <TextInput
      label="Public iftar link"
      type="url"
      value={link}
      onChange={(event) => { setLink(event.target.value); setError(""); }}
      hint="Paste the public link shared by your organiser."
      autoComplete="off"
    />
    {error && <InlineNotice tone="warning">{error}</InlineNotice>}
    <PrimaryButton type="submit">Open iftar</PrimaryButton>
    <p className="text-xs leading-5 text-[var(--muted,#5B6070)]">Demo-created events are available only in the browser where they were saved.</p>
  </form>;
}
