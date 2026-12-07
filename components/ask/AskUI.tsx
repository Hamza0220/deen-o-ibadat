import Link from "next/link";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import type { TeacherType } from "./types";

export function AskHeading({ title, subtitle, backHref, backText }: {
  title: string;
  subtitle: string;
  backHref?: string;
  backText?: string;
}) {
  return <div className="mb-7 min-w-0">
    {backHref && <Link href={backHref} className="mb-4 inline-flex min-h-11 items-center text-sm font-medium text-[var(--muted,#5B6070)] underline decoration-[var(--border,#E6E1D6)] underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent,#946714)]">← {backText ?? "Back"}</Link>}
    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent,#946714)]">Deen o Ibadat · Ask a Teacher</p>
    <h1 className="break-words text-3xl font-semibold leading-tight tracking-[-0.04em] [overflow-wrap:anywhere] sm:text-4xl">{title}</h1>
    <p className="mt-2 max-w-2xl break-words text-base leading-7 text-[var(--muted,#5B6070)] [overflow-wrap:anywhere]">{subtitle}</p>
  </div>;
}

export function AskPanel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`min-w-0 rounded-2xl border border-[var(--border,#E6E1D6)] bg-[var(--surface,#FFFFFF)] p-5 sm:p-7 ${className}`}>{children}</section>;
}

export function AskPrimaryButton({ children, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} className={`inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--accent,#946714)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-contrast,#FFFFFF)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text,#1E2230)] disabled:cursor-not-allowed disabled:opacity-55 ${className}`}>{children}</button>;
}

export function AskSecondaryButton({ children, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} className={`inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--border,#E6E1D6)] bg-[var(--surface,#FFFFFF)] px-4 py-2.5 text-sm font-semibold text-[var(--text,#1E2230)] hover:bg-[var(--bg,#FAF7F0)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent,#946714)] disabled:cursor-not-allowed disabled:opacity-55 ${className}`}>{children}</button>;
}

type FieldProps = { label: string; hint?: string; error?: string; counter?: string };
export function AskInput({ label, hint, error, counter, id, className = "", ...props }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const inputId = id ?? label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return <div className="min-w-0 space-y-1.5">
    <label htmlFor={inputId} className="block text-sm font-semibold">{label}</label>
    <input {...props} id={inputId} aria-invalid={error ? true : undefined} aria-describedby={[hint ? `${inputId}-hint` : "", error ? `${inputId}-error` : "", counter ? `${inputId}-count` : ""].filter(Boolean).join(" ") || undefined} className={`min-h-12 w-full min-w-0 rounded-xl border bg-[var(--surface,#FFFFFF)] px-3.5 text-base text-[var(--text,#1E2230)] placeholder:text-[var(--muted,#5B6070)]/75 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent,#946714)] ${error ? "border-[var(--danger,#B3261E)]" : "border-[var(--border,#E6E1D6)]"} ${className}`} />
    {hint && <p id={`${inputId}-hint`} className="break-words text-sm leading-5 text-[var(--muted,#5B6070)] [overflow-wrap:anywhere]">{hint}</p>}
    {counter && <p id={`${inputId}-count`} className="text-right text-xs text-[var(--muted,#5B6070)]">{counter}</p>}
    {error && <p id={`${inputId}-error`} className="break-words text-sm font-medium text-[var(--danger,#B3261E)] [overflow-wrap:anywhere]">{error}</p>}
  </div>;
}

export function AskTextarea({ label, hint, error, counter, id, className = "", ...props }: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const inputId = id ?? label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return <div className="min-w-0 space-y-1.5">
    <label htmlFor={inputId} className="block text-sm font-semibold">{label}</label>
    <textarea {...props} id={inputId} aria-invalid={error ? true : undefined} aria-describedby={[hint ? `${inputId}-hint` : "", error ? `${inputId}-error` : "", counter ? `${inputId}-count` : ""].filter(Boolean).join(" ") || undefined} className={`w-full min-w-0 rounded-xl border bg-[var(--surface,#FFFFFF)] px-3.5 py-3 text-base leading-6 text-[var(--text,#1E2230)] placeholder:text-[var(--muted,#5B6070)]/75 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent,#946714)] ${error ? "border-[var(--danger,#B3261E)]" : "border-[var(--border,#E6E1D6)]"} ${className}`} />
    {hint && <p id={`${inputId}-hint`} className="break-words text-sm leading-5 text-[var(--muted,#5B6070)] [overflow-wrap:anywhere]">{hint}</p>}
    {counter && <p id={`${inputId}-count`} className="text-right text-xs text-[var(--muted,#5B6070)]">{counter}</p>}
    {error && <p id={`${inputId}-error`} className="break-words text-sm font-medium text-[var(--danger,#B3261E)] [overflow-wrap:anywhere]">{error}</p>}
  </div>;
}

export function AskNotice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warning" | "success" }) {
  const toneClass = tone === "warning"
    ? "border-[var(--danger,#B3261E)]/35 bg-[var(--danger,#B3261E)]/5"
    : tone === "success"
      ? "border-[var(--success,#2F7D55)]/35 bg-[var(--success,#2F7D55)]/5"
      : "border-[var(--accent,#946714)]/30 bg-[var(--accent,#946714)]/5";
  return <div role="status" className={`min-w-0 break-words rounded-xl border px-4 py-3 text-sm leading-6 [overflow-wrap:anywhere] ${toneClass}`}>{children}</div>;
}

export function TeacherBadge({ type }: { type: TeacherType }) {
  const label: Record<TeacherType, string> = { qari: "Qari", hafiz: "Hafiz", alim: "Aalim" };
  return <span className="inline-flex min-h-7 items-center rounded-full border border-[var(--border,#E6E1D6)] bg-[var(--bg,#FAF7F0)] px-2.5 py-1 text-xs font-medium text-[var(--text,#1E2230)]">{label[type]}</span>;
}

export function LoadingAsk({ label = "Loading questions…" }: { label?: string }) {
  return <div role="status" aria-label={label} className="space-y-4">
    <div className="h-8 w-2/3 animate-pulse rounded-lg bg-[var(--border,#E6E1D6)] motion-reduce:animate-none" />
    <div className="h-24 animate-pulse rounded-2xl bg-[var(--border,#E6E1D6)] motion-reduce:animate-none" />
    <div className="h-36 animate-pulse rounded-2xl bg-[var(--border,#E6E1D6)] motion-reduce:animate-none" />
    <span className="sr-only">{label}</span>
  </div>;
}
