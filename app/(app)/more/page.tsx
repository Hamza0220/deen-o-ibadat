import Link from "next/link";
import { PageTransition } from "@/components/app/PageTransition";
import { NoorWorldCard } from "@/components/kids/NoorWorldCard";
import { TranslationToggle } from "@/components/tonight/TranslationToggle";
import { PageHeader } from "@/components/ui/PageHeader";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher";
import { MORE, NAV } from "@/lib/nav";

export const metadata = { title: "All tools" };

/** The app's menu on phones: every tool in one grid, like the "More" tab of a native app. */
export default function MorePage() {
  const items = [...NAV.filter((item) => item.href !== "/more" && item.href !== "/dashboard"), ...MORE];
  return (
    <PageTransition>
      <PageHeader eyebrow="More" title="Everything in one place" subtitle="All the tools of Deen o Ibadat." />
      {/* Phones have no side menu, so its two quick settings live here, like an app's settings row */}
      <section aria-label="Quick settings" className="neu-raised mb-6 grid gap-3 rounded-2xl p-4 lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold">
            Translation <span lang="ur" className="urdu-text font-normal text-muted">ترجمہ</span>
          </p>
          <TranslationToggle />
        </div>
        <ThemeSwitcher compact className="w-full justify-between" />
      </section>
      <NoorWorldCard variant="feature" className="mb-6" />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {items.map(({ href, label, urdu, text, Icon }) => (
          <li key={href}>
            <Link href={href} className="neu-raised-sm neu-press flex h-full min-h-36 flex-col gap-3 rounded-2xl p-4">
              <span className="metal-gold grid h-11 w-11 place-items-center rounded-xl">
                <Icon size={22} aria-hidden />
              </span>
              <span className="font-semibold leading-snug">
                <span data-tr-lang="ur" lang="ur" className="urdu-text">
                  {urdu}
                </span>
                <span data-tr-lang="en">{label}</span>
              </span>
              <span className="text-xs leading-5 text-muted">{text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </PageTransition>
  );
}
