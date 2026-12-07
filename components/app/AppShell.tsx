import type { ReactNode } from "react";
import { MobileTopBar, Sidebar, TabBar } from "./AppNav";

/**
 * App frame used by every page inside app/(app):
 * - Desktop: floating glass sidebar on the left.
 * - Mobile: glass top bar and a native-style bottom tab bar.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="dawn-page min-h-svh">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-raised focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <Sidebar />
      <MobileTopBar />
      <main
        id="content"
        className="mx-auto w-full max-w-6xl px-4 pb-32 pt-6 sm:px-6 lg:pb-12 lg:pl-[19rem] lg:pr-8 lg:pt-10"
      >
        {children}
      </main>
      <TabBar />
    </div>
  );
}
