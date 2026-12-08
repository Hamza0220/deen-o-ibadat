"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { CaretDoubleLeftIcon, CaretDoubleRightIcon, LampIcon, MoonIcon } from "@phosphor-icons/react";
import { NoorWorldCard } from "@/components/kids/NoorWorldCard";
import { ProfileChip } from "@/components/profiles/ProfileChip";
import { RamadanCountdown } from "@/components/ramadan/RamadanCountdown";
import { TranslationToggle } from "@/components/tonight/TranslationToggle";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher";
import { MORE } from "@/lib/nav";
import { RAIL_KEY } from "@/lib/theme";

/**
 * The right-hand rail on wide screens (xl and up): who is using the app, the Ramadan countdown, Noor World,
 * the family and app pages, and the theme. It folds to a strip of icons; the choice is saved on this device
 * (dio:v1:rail) and applied before the first paint (lib/theme.ts), so the page never jumps.
 * What shows when folded is decided by CSS (the rail-closed variant), so it is right even before React loads.
 */

const CHANGE_EVENT = "dio-rail-change";
const APP_LINKS = MORE.filter((item) => item.group === "app");

function subscribeRail(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}
const readFolded = () => document.documentElement.dataset.rail === "closed";
const serverFolded = () => false;

function setFolded(folded: boolean) {
  if (folded) document.documentElement.dataset.rail = "closed";
  else delete document.documentElement.dataset.rail;
  try {
    window.localStorage.setItem(RAIL_KEY, folded ? "closed" : "open");
  } catch {
    // Storage blocked: the rail stays as chosen until the page is closed.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

const ICON_LINK =
  "neu-raised-sm neu-press grid h-11 w-11 place-items-center rounded-full text-muted transition-colors hover:text-text";

export function RightRail() {
  const folded = useSyncExternalStore(subscribeRail, readFolded, serverFolded);

  return (
    <aside
      aria-label="Your space"
      className="glass scroll-reveal fixed inset-y-4 right-4 z-40 hidden w-[var(--rail-w)] flex-col overflow-y-auto overflow-x-hidden rounded-[1.75rem] p-3 transition-[width] duration-300 ease-out xl:flex"
    >
      <div className="flex min-h-11 items-center justify-between gap-2 rail-closed:justify-center">
        <p className="px-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted rail-closed:hidden">Your space</p>
        <button
          type="button"
          onClick={() => setFolded(!folded)}
          aria-expanded={!folded}
          aria-controls="rail-body"
          aria-label={folded ? "Open the side panel" : "Fold the side panel"}
          title={folded ? "Open the side panel" : "Fold the side panel"}
          className={ICON_LINK}
        >
          <CaretDoubleRightIcon size={18} weight="bold" className="rail-closed:hidden" aria-hidden />
          <CaretDoubleLeftIcon size={18} weight="bold" className="hidden rail-closed:block" aria-hidden />
        </button>
      </div>

      {/* Open: the full panel */}
      <div id="rail-body" className="mt-3 flex flex-1 flex-col gap-4 rail-closed:hidden">
        <ProfileChip />
        <RamadanCountdown variant="compact" />
        <NoorWorldCard variant="sidebar" />

        <nav aria-label="Family and app">
          <ul className="space-y-1">
            {APP_LINKS.map(({ href, label, Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="flex min-h-11 items-center gap-3 rounded-[var(--radius-control)] px-3 text-sm font-semibold text-muted transition-colors hover:bg-raised hover:text-text"
                >
                  <Icon size={20} weight="light" aria-hidden />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Translation shown under every Arabic text in the app, and the theme */}
        <div className="mt-auto space-y-3 border-t border-line pt-4">
          <div className="space-y-1.5">
            <p className="flex items-baseline justify-between px-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              Translation <span lang="ur" className="urdu-text text-sm normal-case tracking-normal">ترجمہ</span>
            </p>
            <TranslationToggle className="w-full [&>button]:flex-1" />
          </div>
          <ThemeSwitcher compact className="w-full justify-between" />
        </div>
      </div>

      {/* Folded: one icon for each, with its name for screen readers and on hover */}
      <nav aria-label="Your space, folded" className="mt-3 hidden flex-col items-center gap-3 rail-closed:flex">
        <ProfileChip compact />
        <Link href="/ramadan" aria-label="Ramadan welcome and countdown" title="Ramadan welcome" className={ICON_LINK}>
          <MoonIcon size={22} weight="duotone" className="text-accent" aria-hidden />
        </Link>
        <Link
          href="/kids"
          aria-label="Noor World, for children"
          title="Noor World, for children"
          className="grid h-11 w-11 place-items-center rounded-full bg-[linear-gradient(135deg,#0b1026,#3d2f72)] text-[#f5c451] ring-1 ring-[#f5c451]/40"
        >
          <LampIcon size={22} weight="duotone" aria-hidden />
        </Link>
        <span aria-hidden className="h-px w-8 bg-[var(--border)]" />
        {APP_LINKS.map(({ href, label, Icon }) => (
          <Link key={href} href={href} aria-label={label} title={label} className={ICON_LINK}>
            <Icon size={20} weight="light" aria-hidden />
          </Link>
        ))}
      </nav>
    </aside>
  );
}
