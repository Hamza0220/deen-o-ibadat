import Link from "next/link";
import { Suspense } from "react";
import { AsaanCard, AsaanLoading, AsaanTitle, FOCUS } from "@/components/asaan/ui";
import { ASAAN_SURAHS } from "@/lib/asaan";
import { getChapters } from "@/lib/quran/structure";

export const metadata = { title: "Listen to the Quran" };

/** A short list of surahs many people read often, as large buttons. */
export default function AsaanQuranPage() {
  return (
    <>
      <AsaanTitle en="Listen to the Quran" ur="قرآن سنیں" />
      <p className="mb-5 text-2xl text-[#3d4f45]">Choose a surah. It plays one ayah at a time, in large letters.</p>
      <Suspense fallback={<AsaanLoading />}>
        <SurahList />
      </Suspense>
    </>
  );
}

async function SurahList() {
  const chapters = await getChapters().catch(() => []);
  const list = ASAAN_SURAHS.flatMap((n) => chapters.filter((c) => c.id === n));
  if (list.length === 0) {
    return (
      <AsaanCard className="text-center">
        <p className="text-2xl font-semibold">The surahs could not be loaded. Please try again in a moment.</p>
      </AsaanCard>
    );
  }
  return (
    <ul className="grid gap-4">
      {list.map((c) => (
        <li key={c.id}>
          <Link
            href={`/asaan/quran/${c.id}`}
            className={`flex min-h-24 items-center gap-4 rounded-3xl border-2 border-[#d9cdb3] bg-white px-5 py-3 hover:border-[#0f5132] ${FOCUS}`}
          >
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[#f3ead6] text-2xl font-bold text-[#8a5a12]">
              {c.id}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-3xl font-bold leading-tight">{c.nameSimple}</span>
              <span className="block text-xl text-[#3d4f45]">
                {c.translatedNameUr ? (
                  <span lang="ur" className="urdu-text">
                    {c.translatedNameUr}
                  </span>
                ) : (
                  c.translatedName
                )}{" "}
                · {c.versesCount} ayat
              </span>
            </span>
            <span lang="ar" dir="rtl" className="quran-text shrink-0 text-xl leading-normal">
              {c.nameArabic}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
