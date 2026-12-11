import Link from "next/link";
import type { ReactNode } from "react";
import { FullAppLink } from "@/components/asaan/FullAppLink";
import { FOCUS } from "@/components/asaan/ui";

export const metadata = {
  title: { default: "Asaan mode", template: "%s · Asaan mode" },
  description: "A simple, large-text version of Deen o Ibadat for elders.",
};

/**
 * Asaan mode has its own simple frame: no sidebar, rail or tab bar. Fixed light, high-contrast colours, whatever
 * theme the full app uses, and larger text everywhere.
 */
export default function AsaanLayout({ children }: { children: ReactNode }) {
  return (
    <div
      data-no-chat
      className="flex min-h-svh flex-1 flex-col bg-[#fbf6ea] text-[1.375rem] leading-[1.6] text-[#13261d] [color-scheme:light]">
      <header className="sticky top-0 z-20 border-b-2 border-[#d9cdb3] bg-[#fbf6ea]">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/asaan" className={`min-h-14 rounded-2xl px-1 leading-tight ${FOCUS}`}>
            <span className="block text-xl font-bold">Deen o Ibadat</span>
            <span className="block text-base font-semibold text-[#0f5132]">
              Asaan mode ·{" "}
              <span lang="ur" className="urdu-text">
                آسان موڈ
              </span>
            </span>
          </Link>
          <FullAppLink />
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-4 pb-20">
        {children}
      </main>
    </div>
  );
}
