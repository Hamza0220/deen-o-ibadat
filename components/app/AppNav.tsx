"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpenTextIcon,
  ChatsCircleIcon,
  ForkKnifeIcon,
  GearSixIcon,
  HouseIcon,
  MoonStarsIcon,
  ScrollIcon,
  type Icon,
} from "@phosphor-icons/react";
import { Logo } from "@/components/brand/Logo";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher";
import { cn } from "@/lib/cn";

/** Main app sections. Five at most, so the mobile tab bar stays usable. */
const NAV: { href: string; label: string; Icon: Icon }[] = [
  { href: "/dashboard", label: "Home", Icon: HouseIcon },
  { href: "/tonight", label: "Tonight", Icon: MoonStarsIcon },
  { href: "/quran", label: "Quran", Icon: BookOpenTextIcon },
  { href: "/iftar", label: "Iftar", Icon: ForkKnifeIcon },
  { href: "/ask", label: "Ask", Icon: ChatsCircleIcon },
];

function activeIndex(pathname: string): number {
  return NAV.findIndex((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
}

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

function SidebarView({ pathname }: { pathname: string }) {
  const current = activeIndex(pathname);

  return (
    <aside className="glass fixed inset-y-4 left-4 z-40 hidden w-64 flex-col rounded-[1.75rem] p-4 lg:flex">
      <Link href="/" className="rounded-xl px-2 py-1.5" aria-label="Deen o Ibadat, back to the start page">
        <Logo />
      </Link>

      <nav aria-label="App" className="mt-8 flex-1">
        <ul className="space-y-1.5">
          {NAV.map(({ href, label, Icon }, index) => {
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
      </nav>

      <div className="space-y-3">
        <Link
          href="/hadith"
          aria-current={pathname === "/hadith" ? "page" : undefined}
          className={cn(
            "flex min-h-11 items-center gap-3 rounded-[var(--radius-control)] px-3.5 text-sm font-semibold transition-colors",
            pathname === "/hadith" ? "neu-raised-sm text-text" : "text-muted hover:bg-raised hover:text-text",
          )}
        >
          <ScrollIcon size={20} weight="light" aria-hidden />
          Hadith of the day
        </Link>
        <Link
          href="/settings"
          aria-current={pathname === "/settings" ? "page" : undefined}
          className={cn(
            "flex min-h-11 items-center gap-3 rounded-[var(--radius-control)] px-3.5 text-sm font-semibold transition-colors",
            pathname === "/settings" ? "neu-raised-sm text-text" : "text-muted hover:bg-raised hover:text-text",
          )}
        >
          <GearSixIcon size={20} weight="light" aria-hidden />
          Settings
        </Link>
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
            href="/hadith"
            aria-label="Hadith of the day"
            className="neu-raised-sm neu-press grid h-11 w-11 place-items-center rounded-full text-muted"
          >
            <ScrollIcon size={22} weight="light" aria-hidden />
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
