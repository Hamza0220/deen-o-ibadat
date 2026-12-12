import Link from "next/link";
import { BookOpenTextIcon, ClockIcon, CompassIcon, HouseIcon, MoonStarsIcon } from "@phosphor-icons/react/ssr";

/** Calm 404 page matching Deen o Ibadat's paper, night, and sepia themes. */
export default function NotFound() {
  return (
    <main className="dawn-page grid min-h-svh place-items-center px-4 py-12">
      <section aria-labelledby="not-found-title" className="neu-raised grain bg-raised w-full max-w-lg p-7 text-center sm:p-10">
        <div className="relative z-[2]">
          <span className="metal-gold mx-auto grid h-14 w-14 place-items-center rounded-2xl">
            <CompassIcon size={28} weight="duotone" aria-hidden />
          </span>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-accent">Page not found · 404</p>
          <h1 id="not-found-title" className="font-display-tight mt-2 text-3xl font-semibold sm:text-4xl">
            We could not find that page
          </h1>
          <p lang="ur" dir="rtl" className="urdu-text mt-2 text-xl text-muted">
            یہ صفحہ نہیں مل سکا
          </p>
          <p className="mt-3 text-sm leading-6 text-muted">
            The link may have changed, expired, or been mistyped. Choose where you would like to go next:
          </p>

          <nav aria-label="Helpful pages" className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/dashboard"
              className="metal-gold inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold"
            >
              <HouseIcon size={16} weight="fill" aria-hidden />
              Home
            </Link>
            <Link
              href="/quran"
              className="neu-raised-sm neu-press inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold"
            >
              <BookOpenTextIcon size={16} aria-hidden />
              Quran
            </Link>
            <Link
              href="/tonight"
              className="neu-raised-sm neu-press inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold"
            >
              <MoonStarsIcon size={16} aria-hidden />
              Tonight
            </Link>
            <Link
              href="/prayer"
              className="neu-raised-sm neu-press inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold"
            >
              <ClockIcon size={16} aria-hidden />
              Prayer times
            </Link>
          </nav>
        </div>
      </section>
    </main>
  );
}
