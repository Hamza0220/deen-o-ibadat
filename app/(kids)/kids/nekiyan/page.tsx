import Link from "next/link";
import { MapTrifoldIcon } from "@phosphor-icons/react/ssr";
import { GoodDeeds } from "@/components/kids/GoodDeeds";

export const metadata = { title: "My good deeds", other: { google: "notranslate" } };

/** The good deeds chart in Noor World: stickers for each good deed, a Ramadan board and an Eid card. On device. */
export default function NekiyanPage() {
  return (
    <div className="relative isolate flex min-h-svh flex-1 flex-col">
      <div
        aria-hidden
        className="absolute inset-0 -z-20 bg-[linear-gradient(180deg,#0b1026_0%,#1b1d52_35%,#3d2f72_70%,#8f5a86_100%)]"
      />
      <header className="sticky top-0 z-20 px-3 pt-3">
        <nav aria-label="Noor World" className="liquid-glass mx-auto flex max-w-2xl items-center gap-3 bg-[#0b1026]/40 px-2 py-1.5">
          <Link
            href="/kids"
            className="flex min-h-14 items-center gap-2 rounded-2xl px-3 font-bold text-[#fff8e6] transition-colors hover:bg-white/10"
          >
            <MapTrifoldIcon weight="duotone" className="size-7" aria-hidden />
            <span className="leading-tight">
              Map
              <span lang="ur" className="urdu-text block text-sm font-normal leading-[1.8] text-[#f5c451]">
                نقشہ
              </span>
            </span>
          </Link>
          <p className="ml-auto pr-3 text-right text-sm font-bold leading-tight text-[#fff8e6]">
            My good deeds
            <span lang="ur" className="urdu-text block text-sm font-normal leading-[1.8] text-[#f5c451]">
              میری نیکیاں
            </span>
          </p>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-6">
        <h1 className="sr-only">My good deeds</h1>
        <GoodDeeds />
        <p className="mt-8 text-center text-xs leading-5 text-white/70">
          Your stickers stay on this device. Nothing is sent anywhere.
        </p>
      </main>
    </div>
  );
}
