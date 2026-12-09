import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeftIcon } from "@phosphor-icons/react/ssr";

/** Page title block: one h1 per page, with optional eyebrow, back link and actions. */
export function PageHeader({
  eyebrow,
  title,
  subtitle,
  backHref,
  backLabel = "Back",
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  backHref?: string;
  backLabel?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {backHref && (
          <Link
            href={backHref}
            className="mb-2 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-text sm:mb-4"
          >
            <ArrowLeftIcon size={16} weight="light" aria-hidden />
            {backLabel}
          </Link>
        )}
        {eyebrow && (
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-accent">{eyebrow}</p>
        )}
        <h1 className="font-display-tight text-[2.1rem] font-semibold leading-[1.1] text-balance break-words sm:text-5xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-[0.95rem] leading-6 text-muted text-pretty sm:mt-3 sm:text-base sm:leading-7">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-3">{actions}</div>}
    </header>
  );
}
