import Link from "next/link";
import { Suspense } from "react";
import { ArrowRightIcon, BookOpenTextIcon } from "@phosphor-icons/react/ssr";
import { PageTransition } from "@/components/app/PageTransition";
import { BookmarksList } from "@/components/quran/Bookmarks";
import { ContinueReading } from "@/components/quran/ContinueReading";
import { OfflineQuranCard } from "@/components/quran/OfflineQuranCard";
import { QuickQuranAccess } from "@/components/quran/QuickQuranAccess";
import { IconBadge } from "@/components/ui/IconBadge";
import { PageHeader } from "@/components/ui/PageHeader";
import { MUSHAFS } from "@/lib/quran/mushaf-config";
import { getChapters } from "@/lib/quran/structure";

export const metadata = { title: "Quran", other: { google: "notranslate" } };

/** Step 1 of reading: pick the mushaf you are used to. */
export default function QuranPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow="Quran"
        title="Read the Quran"
        subtitle="Choose the mushaf you are used to. Page and line layout match the printed copy."
      />
      <ContinueReading />
      <OfflineQuranCard className="mb-6" />
      <BookmarksList className="mb-6" />
      <Suspense fallback={<div className="neu-raised mb-6 h-28 motion-safe:animate-pulse" />}>
        <QuickQuranSection />
      </Suspense>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {MUSHAFS.map((m) => (
          <li key={m.key}>
            <Link href={`/quran/${m.key}`} className="neu-raised neu-press group flex h-full flex-col p-5">
              <div className="flex items-center justify-between">
                <IconBadge>
                  <BookOpenTextIcon size={22} weight="light" />
                </IconBadge>
                <span className="neu-inset px-3 py-1 text-xs font-semibold text-accent">
                  {m.lines} lines · {m.pages} pages
                </span>
              </div>
              <h2 className="font-display-tight mt-4 text-2xl font-semibold">{m.name}</h2>
              <p className="mt-1 flex-1 text-sm leading-6 text-muted">{m.description}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-accent">
                Choose a surah
                <ArrowRightIcon size={14} weight="bold" className="transition-transform group-hover:translate-x-1" aria-hidden />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-8 text-center text-xs text-muted">
        Quran text, layouts and fonts provided by Quran Foundation.
      </p>
    </PageTransition>
  );
}

async function QuickQuranSection() {
  const chapters = await getChapters().catch(() => []);
  const options = chapters.map((c) => ({ id: c.id, nameSimple: c.nameSimple, versesCount: c.versesCount }));
  return <QuickQuranAccess chapters={options} className="mb-6" />;
}
