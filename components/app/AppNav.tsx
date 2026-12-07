"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type UIEvent } from "react";
import { GearSixIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { Logo } from "@/components/brand/Logo";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher";
import { MORE, NAV, activeIndex, isActive } from "@/lib/nav";
import { cn } from "@/lib/cn";

/**
 * Direction for the page slide: moving to a tab on the right slides forward,
 * to the left slides back (like native tab apps).
 */
function directionTo(target: number, current: number): ["nav-forward"] | ["nav-back"] | undefined {
  if (current < 0 || target === current) return undefined;
  return target > current ? ["nav-forward"] : ["nav-back"];
}

/* ------------------------------ Desktop sidebar ------------------------------ */

export function Sidebar() {
  return <SidebarView pathname={usePathname()} />;
}

/** Static version shown while the URL is not known yet (prerender), so nothing is highlighted. */
export function SidebarFallback() {
  return <SidebarView pathname="" />;
}

/** How long the scrollbar stays visible after the last scroll event. */
const SCROLLBAR_HIDE_MS = 900;

function SidebarView({ pathname }: { pathname: string }) {
  const current = activeIndex(pathname);
  const hideTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(hideTimer.current), []);

  // Show the scrollbar only while the sidebar scrolls (see .scroll-reveal). Set directly on the
  // element so scrolling never re-renders the sidebar.
  function revealScrollbar(event: UIEvent<HTMLElement>) {
    const el = event.currentTarget;
    el.dataset.scrolling = "";
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => delete el.dataset.scrolling, SCROLLBAR_HIDE_MS);
  }

  return (
    <aside
      onScroll={revealScrollbar}
      className="glass scroll-reveal fixed inset-y-4 left-4 z-40 hidden w-64 flex-col overflow-y-auto rounded-[1.75rem] p-4 lg:flex"
    >
      <Link href="/" className="rounded-xl px-2 py-1.5" aria-label="Deen o Ibadat, back to the start page">
        <Logo />
      </Link>

      <nav aria-label="App" className="mt-8 flex-1">
        <ul className="space-y-1.5">
          {NAV.filter((item) => item.href !== "/more").map(({ href, label, Icon }, index) => {
            const active = index === current;
            return (
              <li key={href}>
                <Link
                  href={href}
                  transitionTypes={directionTo(index, current)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-12 items-center gap-3 rounded-[var(--radius-control)] px-3.5 text-sm font-semibold transition-all duration-200",
                    active ? "neu-raised-sm text-text" : "text-muted hover:bg-raised hover:text-text",
                  )}
                >
                  <Icon size={22} weight={active ? "duotone" : "light"} className={active ? "text-accent" : ""} aria-hidden />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>

        <p className="mt-6 px-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-muted">More</p>
        <ul className="mt-2 space-y-1">
          {MORE.map(({ href, label, Icon }) => {
            const active = isActive(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-[var(--radius-control)] px-3.5 text-sm font-semibold transition-colors",
                    active ? "neu-raised-sm text-text" : "text-muted hover:bg-raised hover:text-text",
                  )}
                >
                  <Icon size={20} weight={active ? "duotone" : "light"} className={active ? "text-accent" : ""} aria-hidden />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-4">
        <ThemeSwitcher compact className="w-full justify-between" />
      </div>
    </aside>
  );
}

/* ------------------------------- Mobile top bar ------------------------------ */

export function MobileTopBar() {
  return (
    <header className="sticky top-0 z-40 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] lg:hidden">
      <div className="glass flex items-center justify-between rounded-full py-1.5 pl-4 pr-1.5">
        <Link href="/" aria-label="Deen o Ibadat, back to the start page" className="rounded-full">
          <Logo />
        </Link>
        <div className="flex gap-2">
          <Link
            href="/search"
            aria-label="Search the Quran"
            className="neu-raised-sm neu-press grid h-11 w-11 place-items-center rounded-full text-muted"
          >
            <MagnifyingGlassIcon size={22} weight="light" aria-hidden />
          </Link>
          <Link
            href="/settings"
            aria-label="Settings"
            className="neu-raised-sm neu-press grid h-11 w-11 place-items-center rounded-full text-muted"
          >
            <GearSixIcon size={22} weight="light" aria-hidden />
          </Link>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------ Mobile tab bar ------------------------------- */

export function TabBar() {
  return <TabBarView pathname={usePathname()} />;
}

export function TabBarFallback() {
  return <TabBarView pathname="" />;
}

function TabBarView({ pathname }: { pathname: string }) {
  const current = activeIndex(pathname);

  return (
    <nav
      aria-label="App"
      className="fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <ul className="glass grid grid-cols-5 gap-1 rounded-[1.75rem] p-1.5">
        {NAV.map(({ href, label, Icon }, index) => {
          const active = index === current;
          return (
            <li key={href}>
              <Link
                href={href}
                transitionTypes={directionTo(index, current)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-[1.25rem] text-[0.68rem] font-semibold transition-all duration-200 active:scale-95",
                  active ? "neu-raised-sm text-accent" : "text-muted",
                )}
              >
                <Icon size={24} weight={active ? "duotone" : "light"} aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
