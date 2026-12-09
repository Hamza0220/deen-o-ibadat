import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeftIcon } from "@phosphor-icons/react/ssr";

/**
 * Shared pieces of Asaan mode. One palette everywhere: warm cream background, deep green ink and accent, gold
 * borders. Text contrast is above 7:1 (WCAG AAA). Every tap target is at least 64 px tall. No animation.
 */

/** Focus ring used on every Asaan control: thick and easy to see. */
export const FOCUS = "focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#0f5132]";

/** Page title with a large "Back" button to the Asaan home. */
export function AsaanTitle({ en, ur, back = true }: { en: string; ur: string; back?: boolean }) {
  return (
    <div className="mt-6 mb-6">
      {back && (
        <Link
          href="/asaan"
          className={`inline-flex min-h-16 items-center gap-3 rounded-2xl border-2 border-[#d9cdb3] bg-white px-5 text-xl font-bold ${FOCUS}`}
        >
          <ArrowLeftIcon size={28} weight="bold" aria-hidden />
          Back
          <span lang="ur" className="urdu-text text-xl font-normal">
            واپس
          </span>
        </Link>
      )}
      <h1 className="mt-5 text-4xl font-bold leading-tight sm:text-5xl">{en}</h1>
      <p lang="ur" dir="rtl" className="urdu-text mt-1 text-3xl leading-[1.9] text-[#0f5132] sm:text-4xl">
        {ur}
      </p>
    </div>
  );
}

/** A card with a clear border: white by default, or a solid colour (then with white text) for the key number. */
export function AsaanCard({
  children,
  className = "",
  solid,
}: {
  children: ReactNode;
  className?: string;
  /** Background colour for a solid card, e.g. "#0f5132" */
  solid?: string;
}) {
  return (
    <div
      className={`rounded-3xl border-2 p-5 sm:p-7 ${solid ? "text-white" : "border-[#d9cdb3] bg-white"} ${className}`}
      style={solid ? { background: solid, borderColor: solid } : undefined}
    >
      {children}
    </div>
  );
}

/** A still loading block (no animation in Asaan mode). */
export function AsaanLoading({ label = "Loading" }: { label?: string }) {
  return (
    <AsaanCard className="text-center">
      <p className="text-2xl font-semibold">{label}…</p>
      <p lang="ur" className="urdu-text text-2xl">
        ذرا انتظار کریں
      </p>
    </AsaanCard>
  );
}
