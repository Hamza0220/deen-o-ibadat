import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AsaanReciter } from "@/components/asaan/AsaanReciter";
import { AsaanCard, AsaanLoading, AsaanTitle } from "@/components/asaan/ui";
import { ASAAN_SURAHS } from "@/lib/asaan";
import { getRecitationRange } from "@/lib/quran/recitation";
import { getChapters } from "@/lib/quran/structure";
import { getSurahAyat } from "@/lib/quran/surah-verses";
import { RECITER } from "@/lib/quran/tonight";

export const metadata = { title: "Surah" };

/** Only the surahs of the Asaan list are offered, built ahead of time. */
export function generateStaticParams() {
  return ASAAN_SURAHS.map((n) => ({ surah: String(n) }));
}

export default function AsaanSurahPage({ params }: { params: Promise<{ surah: string }> }) {
  return (
    <Suspense fallback={<AsaanLoading />}>
      <Surah params={params} />
    </Suspense>
  );
}

async function Surah({ params }: { params: Promise<{ surah: string }> }) {
  const n = Number((await params).surah);
  if (!(ASAAN_SURAHS as readonly number[]).includes(n)) notFound();
  const chapters = await getChapters().catch(() => []);
  const chapter = chapters.find((c) => c.id === n);
  if (!chapter) notFound();

  const [ayat, recitation] = await Promise.all([
    getSurahAyat(n, chapter.versesCount).catch(() => []),
    getRecitationRange(`${n}:1`, `${n}:${chapter.versesCount}`, RECITER.id, true).catch(() => []),
  ]);

  return (
    <>
      <AsaanTitle en={chapter.nameSimple} ur={chapter.translatedNameUr || chapter.translatedName} />
      {ayat.length === 0 ? (
        <AsaanCard className="text-center">
          <p className="text-2xl font-semibold">This surah could not be loaded. Please try again in a moment.</p>
        </AsaanCard>
      ) : (
        <AsaanReciter ayat={ayat} tracks={recitation.map((r) => ({ key: r.key, url: r.url, clip: r.clip }))} />
      )}
      <p className="mt-8 text-lg text-[#3d4f45]">
        Arabic and recitation ({RECITER.name}): Quran Foundation. Urdu: Fatah Muhammad Jalandhari. English: Saheeh
        International. Shown unaltered.
      </p>
    </>
  );
}
