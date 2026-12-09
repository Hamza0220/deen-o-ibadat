"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type UIEvent } from "react";
import { CaretDownIcon, LampIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { Logo } from "@/components/brand/Logo";
import { NoorWorldCard } from "@/components/kids/NoorWorldCard";
import { ProfileChip } from "@/components/profiles/ProfileChip";
import { TranslationToggle } from "@/components/tonight/TranslationToggle";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher";
import { MORE, NAV, NAV_GROUPS, activeIndex, isActive } from "@/lib/nav";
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

      {/* Noor World is the children's own space: shown on its own, never buried in the menu.
          On wide screens it sits in the right-hand rail instead (RightRail.tsx). */}
      <NoorWorldCard variant="sidebar" className="mt-6 xl:hidden" />

      <nav aria-label="App" className="mt-6 flex-1">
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

        {/* The other tools, folded into groups so the sidebar stays calm. The group of the open page starts open. */}
        <div className="mt-5 space-y-1">
          {NAV_GROUPS.map((group) => {
            const items = MORE.filter((item) => item.group === group.id);
            const holdsPage = items.some((item) => isActive(pathname, item.href));
            return (
              <details
                key={group.id}
                open={holdsPage}
                className={cn("group/nav", group.id === "app" && "xl:hidden")}
              >
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between rounded-[var(--radius-control)] px-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-muted transition-colors hover:bg-raised hover:text-text [&::-webkit-details-marker]:hidden">
                  <span>
                    {group.label} <span className="ml-1 font-medium tracking-normal opacity-70">{items.length}</span>
                  </span>
                  <CaretDownIcon size={14} weight="bold" className="transition-transform duration-200 group-open/nav:rotate-180" aria-hidden />
                </summary>
                <ul className="mb-2 mt-1 space-y-1">
                  {items.map(({ href, label, Icon }) => {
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
              </details>
            );
          })}
        </div>
      </nav>

      {/* On wide screens the profile and theme live in the right-hand rail */}
      <div className="mt-4 space-y-2 border-t border-line pt-4 xl:hidden">
        <ProfileChip />
        <div className="space-y-1.5">
          <p className="flex items-baseline justify-between px-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            Translation <span lang="ur" className="urdu-text text-sm normal-case tracking-normal">ترجمہ</span>
          </p>
          <TranslationToggle className="w-full [&>button]:flex-1" />
        </div>
        <ThemeSwitcher compact className="w-full justify-between" />
      </div>
    </aside>
  );
}

/* ------------------------------- Mobile top bar ------------------------------ */

export function MobileTopBar() {
  return (
    <header className="sticky top-0 z-40 select-none px-3 pt-[max(0.6rem,env(safe-area-inset-top))] lg:hidden">
      {/* Grows a deeper shadow once the page scrolls under it (app-topbar, CSS scroll timeline) */}
      <div className="app-topbar glass flex items-center justify-between gap-2 rounded-full py-1.5 pl-3.5 pr-1.5">
        <Link href="/" aria-label="Deen o Ibadat, back to the start page" className="shrink-0 whitespace-nowrap rounded-full">
          <Logo />
        </Link>
        <div className="flex shrink-0 gap-1.5 min-[400px]:gap-2">
          {/* Noor World for children, always one tap away (icon only on the narrowest phones) */}
          <Link
            href="/kids"
            aria-label="Noor World, for children"
            className="flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full bg-[linear-gradient(135deg,#0b1026,#3d2f72)] px-2.5 text-xs font-semibold text-[#fff8e6] ring-1 ring-[#f5c451]/40 min-[400px]:px-3"
          >
            <LampIcon size={20} weight="duotone" className="text-[#f5c451]" aria-hidden />
            <span className="hidden min-[400px]:inline">Kids</span>
          </Link>
          <Link
            href="/search"
            aria-label="Search the Quran"
            className="neu-raised-sm neu-press grid h-11 w-11 place-items-center rounded-full text-muted max-[359px]:hidden"
          >
            <MagnifyingGlassIcon size={22} weight="light" aria-hidden />
          </Link>
          <ProfileChip compact />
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
      className="fixed inset-x-0 bottom-0 z-50 select-none px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <ul className="app-tabbar glass relative grid grid-cols-5 rounded-[1.75rem] px-1 py-1.5">
        {NAV.map(({ href, label, Icon }, index) => {
          const active = index === current;
          return (
            <li key={href}>
              <Link
                href={href}
                transitionTypes={directionTo(index, current)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group flex min-h-14 flex-col items-center justify-center gap-1 text-[0.68rem] font-semibold tracking-wide transition-colors duration-200",
                  active ? "text-accent" : "text-muted",
                )}
              >
                {/* Native-style capsule behind the active icon; a press dips the icon slightly */}
                <span
                  className={cn(
                    "grid h-8 w-14 place-items-center rounded-full transition-all duration-300 ease-out group-active:scale-90",
                    active ? "metal-gold text-[#1c1917] shadow-[0_6px_16px_-6px_rgba(184,134,11,0.7)]" : "bg-transparent",
                  )}
                >
                  <Icon size={22} weight={active ? "fill" : "regular"} aria-hidden />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
