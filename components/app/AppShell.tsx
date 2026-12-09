import { Suspense, type ReactNode } from "react";
import { MobileTopBar, Sidebar, SidebarFallback, TabBar, TabBarFallback } from "./AppNav";
import { AdhanAlerts } from "@/components/prayer/AdhanAlerts";
import { RightRail } from "./RightRail";

/**
 * App frame used by every page inside app/(app):
 * - Desktop: floating glass sidebar on the left; on wide screens (xl) also a folding rail on the right.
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
      {/* usePathname() must sit inside Suspense so dynamic pages can still prerender */}
      <Suspense fallback={<SidebarFallback />}>
        <Sidebar />
      </Suspense>
      <RightRail />
      <AdhanAlerts />
      <MobileTopBar />
      <main
        id="content"
        className="w-full px-4 pb-32 pt-4 transition-[padding] duration-300 ease-out sm:px-6 sm:pt-6 lg:pb-12 lg:pl-[19rem] lg:pr-8 lg:pt-10 xl:pr-[calc(var(--rail-w)+2.5rem)]"
      >
        {/* Pages use the full width between the sidebar and the rail; capped only on very wide screens. */}
        <div className="mx-auto w-full max-w-[100rem]">{children}</div>
      </main>
      <Suspense fallback={<TabBarFallback />}>
        <TabBar />
      </Suspense>
    </div>
  );
}
