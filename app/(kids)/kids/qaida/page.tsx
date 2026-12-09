import Link from "next/link";
import { Suspense } from "react";
import { MapTrifoldIcon } from "@phosphor-icons/react/ssr";
import { QaidaTutor } from "@/components/kids/QaidaTutor";
import { NightLoading } from "@/components/kids/NoorWorld";
import { Siraj } from "@/components/kids/Siraj";
import { getQaidaLessons } from "@/lib/qaida/lessons";

export const metadata = { title: "Noorani Qaida", other: { google: "notranslate" } };

/** Noorani Qaida in Noor World: the Qari reads, the child says it after him, then compares. */
export default function QaidaPage() {
  return (
    <div className="relative isolate flex min-h-svh flex-1 flex-col">
      <div
        aria-hidden
        className="absolute inset-0 -z-20 bg-[linear-gradient(180deg,#0b1026_0%,#1b1d52_35%,#3d2f72_70%,#8f5a86_100%)]"
      />

      <header className="sticky top-0 z-20 px-3 pt-3">
        <nav aria-label="Noor World" className="liquid-glass mx-auto flex max-w-xl items-center gap-3 bg-[#0b1026]/40 px-2 py-1.5">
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
            Noorani Qaida
            <span lang="ur" className="urdu-text block text-sm font-normal leading-[1.8] text-[#f5c451]">
              نورانی قاعدہ
            </span>
          </p>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 px-4 pb-16">
        <div className="kw-rise mt-6 flex flex-col items-center text-center">
          <Siraj className="kw-float w-14" gradientId="qaida-page-siraj" />
          <h1 className="mt-2 font-display-tight text-4xl font-semibold text-[#fff8e6] sm:text-5xl">Learn to read</h1>
          <p lang="ur" className="urdu-text text-3xl leading-[2.3] text-[#f5c451]">
            پڑھنا سیکھیں
          </p>
          <p className="text-base font-semibold text-white/85">Listen to the Qari, then say it yourself.</p>
          <p lang="ur" className="urdu-text text-lg text-white/80">
            قاری کو سنیں، پھر خود پڑھیں
          </p>
        </div>

        <div className="mt-8">
          <Suspense fallback={<NightLoading />}>
            <Lessons />
          </Suspense>
        </div>

        <p className="mt-8 text-center text-xs leading-5 text-white/70">
          Words, meanings and the Qari&apos;s voice: Quran Foundation word-by-word recitation, shown unaltered. Nothing
          here is read or written by a computer voice. If you record yourself, it stays on this page and is never
          saved or sent anywhere. Your stars stay on this device.
        </p>
      </main>
    </div>
  );
}

async function Lessons() {
  const lessons = await getQaidaLessons().catch(() => []);
  if (lessons.length === 0) {
    return (
      <div className="clay px-6 py-5 text-center [--clay:#fff4dc]">
        <p className="font-extrabold">The lessons are resting for a moment.</p>
        <p lang="ur" className="urdu-text text-lg">
          سبق ابھی آرام کر رہے ہیں، تھوڑی دیر بعد آئیں
        </p>
      </div>
    );
  }
  return <QaidaTutor lessons={lessons} />;
}
