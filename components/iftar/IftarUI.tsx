import Link from "next/link";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";

export function PageHeading({ title, subtitle, backHref, backLabel }: { title: string; subtitle: string; backHref?: string; backLabel?: string }) {
  return (
    <div className="mb-7">
      {backHref && <Link href={backHref} className="mb-4 inline-flex min-h-11 items-center text-sm font-medium text-[var(--muted,#5B6070)] underline decoration-[var(--border,#E6E1D6)] underline-offset-4 hover:text-[var(--text,#1E2230)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent,#946714)]">← {backLabel ?? "Back"}</Link>}
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent,#946714)]">Deen o Ibadat · Iftar Table</p>
      <h1 className="min-w-0 break-words font-[family-name:var(--font-geist-sans)] text-3xl font-semibold leading-tight tracking-[-0.04em] [overflow-wrap:anywhere] sm:text-4xl">{title}</h1>
      <p className="mt-2 max-w-2xl break-words text-base leading-7 text-[var(--muted,#5B6070)] [overflow-wrap:anywhere]">{subtitle}</p>
    </div>
  );
}

export function Panel({ children, className = "", id }: { children: ReactNode; className?: string; id?: string }) {
  return <section id={id} className={`min-w-0 rounded-2xl border border-[var(--border,#E6E1D6)] bg-[var(--surface,#FFFFFF)] p-5 sm:p-7 ${className}`}>{children}</section>;
}

export function PrimaryButton({ children, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} className={`inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--accent,#946714)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-contrast,#FFFFFF)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text,#1E2230)] disabled:cursor-not-allowed disabled:opacity-55 ${className}`}>{children}</button>;
}

export function SecondaryButton({ children, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} className={`inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--border,#E6E1D6)] bg-[var(--surface,#FFFFFF)] px-4 py-2.5 text-sm font-semibold text-[var(--text,#1E2230)] transition-colors hover:bg-[var(--bg,#FAF7F0)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent,#946714)] disabled:cursor-not-allowed disabled:opacity-55 ${className}`}>{children}</button>;
}

export function QuietButton({ children, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} className={`inline-flex min-h-11 items-center justify-center rounded-xl px-3 py-2 text-sm font-medium text-[var(--muted,#5B6070)] hover:bg-[var(--bg,#FAF7F0)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent,#946714)] ${className}`}>{children}</button>;
}

type FieldProps = { label: string; hint?: string; error?: string; counter?: string; children?: never };
export function TextInput({ label, hint, error, counter, className = "", id, ...props }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const inputId = id ?? label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return <div className="space-y-1.5">
    <label htmlFor={inputId} className="block text-sm font-semibold">{label}</label>
    <input {...props} id={inputId} aria-invalid={error ? true : undefined} aria-describedby={[hint ? `${inputId}-hint` : "", error ? `${inputId}-error` : "", counter ? `${inputId}-count` : ""].filter(Boolean).join(" ") || undefined} className={`min-h-12 w-full min-w-0 rounded-xl border bg-[var(--surface,#FFFFFF)] px-3.5 text-base text-[var(--text,#1E2230)] placeholder:text-[var(--muted,#5B6070)]/75 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent,#946714)] ${error ? "border-[var(--danger,#B3261E)]" : "border-[var(--border,#E6E1D6)]"} ${className}`} />
    {hint && <p id={`${inputId}-hint`} className="text-sm leading-5 text-[var(--muted,#5B6070)]">{hint}</p>}
    {counter && <p id={`${inputId}-count`} className="text-right text-xs text-[var(--muted,#5B6070)]">{counter}</p>}
    {error && <p id={`${inputId}-error`} className="text-sm font-medium text-[var(--danger,#B3261E)]">{error}</p>}
  </div>;
}

export function TextArea({ label, hint, error, counter, className = "", id, ...props }: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const inputId = id ?? label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return <div className="space-y-1.5">
    <label htmlFor={inputId} className="block text-sm font-semibold">{label}</label>
    <textarea {...props} id={inputId} aria-invalid={error ? true : undefined} aria-describedby={[hint ? `${inputId}-hint` : "", error ? `${inputId}-error` : "", counter ? `${inputId}-count` : ""].filter(Boolean).join(" ") || undefined} className={`w-full min-w-0 rounded-xl border bg-[var(--surface,#FFFFFF)] px-3.5 py-3 text-base leading-6 text-[var(--text,#1E2230)] placeholder:text-[var(--muted,#5B6070)]/75 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent,#946714)] ${error ? "border-[var(--danger,#B3261E)]" : "border-[var(--border,#E6E1D6)]"} ${className}`} />
    {hint && <p id={`${inputId}-hint`} className="text-sm leading-5 text-[var(--muted,#5B6070)]">{hint}</p>}
    {counter && <p id={`${inputId}-count`} className="text-right text-xs text-[var(--muted,#5B6070)]">{counter}</p>}
    {error && <p id={`${inputId}-error`} className="text-sm font-medium text-[var(--danger,#B3261E)]">{error}</p>}
  </div>;
}

export function InlineNotice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warning" | "success" }) {
  const toneClass = tone === "warning"
    ? "border-[var(--danger,#B3261E)]/35 bg-[var(--danger,#B3261E)]/5"
    : tone === "success"
      ? "border-[var(--success,#2F7D55)]/35 bg-[var(--success,#2F7D55)]/5"
      : "border-[var(--accent,#946714)]/30 bg-[var(--accent,#946714)]/5";
  return <div role="status" className={`rounded-xl border px-4 py-3 text-sm leading-6 ${toneClass}`}>{children}</div>;
}

export function LoadingState({ label = "Loading iftar details…" }: { label?: string }) {
  return <div role="status" aria-label={label} className="space-y-4">
    <div className="h-8 w-2/3 animate-pulse rounded-lg bg-[var(--border,#E6E1D6)] motion-reduce:animate-none" />
    <div className="h-24 animate-pulse rounded-2xl bg-[var(--border,#E6E1D6)] motion-reduce:animate-none" />
    <div className="h-36 animate-pulse rounded-2xl bg-[var(--border,#E6E1D6)] motion-reduce:animate-none" />
    <span className="sr-only">{label}</span>
  </div>;
}

