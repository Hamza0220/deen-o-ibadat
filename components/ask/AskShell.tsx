import Link from "next/link";
import type { ReactNode } from "react";

export const LEARNING_NOTICE = "For learning only, not a fatwa. For rulings, please ask a qualified mufti.";

export function AskShell({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-[100dvh] bg-[var(--bg,#FAF7F0)] text-[var(--text,#1E2230)]">
      <header className="border-b border-[var(--border,#E6E1D6)] bg-[var(--surface,#FFFFFF)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <Link href="/ask" className="flex min-h-11 min-w-0 items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent,#946714)]">
            <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--accent,#946714)] text-sm font-semibold text-[var(--accent-contrast,#FFFFFF)]">A</span>
            <span className="leading-tight"><span className="block font-semibold tracking-tight">Ask a Teacher</span><span className="block text-xs text-[var(--muted,#5B6070)]">Learn together, with care</span></span>
          </Link>
          <nav aria-label="Main navigation" className="flex shrink-0 items-center gap-1 text-sm">
            <Link href="/" className="hidden min-h-11 items-center rounded-lg px-3 text-[var(--muted,#5B6070)] hover:bg-[var(--bg,#FAF7F0)] sm:flex">Home</Link>
            <Link href="/iftar" className="min-h-11 rounded-lg px-3 py-3 text-[var(--muted,#5B6070)] hover:bg-[var(--bg,#FAF7F0)]">Iftar</Link>
            <Link href="/ask" aria-current="page" className="min-h-11 rounded-lg px-3 py-3 font-medium text-[var(--accent,#946714)]">Ask</Link>
          </nav>
        </div>
      </header>
      <div className="mx-auto w-full min-w-0 max-w-5xl px-5 pt-5 sm:px-8 sm:pt-7">
        <div role="note" className="rounded-xl border border-[var(--accent,#946714)]/30 bg-[var(--accent,#946714)]/5 px-4 py-3 text-sm leading-6">{LEARNING_NOTICE}</div>
      </div>
      <div className="mx-auto w-full min-w-0 max-w-5xl px-5 pb-12 pt-6 sm:px-8 sm:pt-8">{children}</div>
      <footer className="border-t border-[var(--border,#E6E1D6)]">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-5 py-6 text-sm text-[var(--muted,#5B6070)] sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>Questions are answered by volunteer teachers, never AI.</p>
          <p>Sample data · Local-only demo · No real authentication</p>
        </div>
      </footer>
    </main>
  );
}
