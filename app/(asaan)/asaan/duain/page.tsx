import { Suspense } from "react";
import { AsaanCard, AsaanLoading, AsaanTitle } from "@/components/asaan/ui";
import { getHadith, type HadithCollection } from "@/lib/hadith";
import { getVerses } from "@/lib/quran/verses";

export const metadata = { title: "Duas" };

/**
 * Ramadan duas in large text: from the hadith (with the scholars' gradings, as the source gives them) and from the
 * Quran. Every text is shown unaltered from its source; nothing is typed by hand.
 */

const HADITH: { collection: HadithCollection; number: number; en: string; ur: string }[] = [
  { collection: "bukhari", number: 1923, en: "The blessing of sehri", ur: "سحری میں برکت" },
  { collection: "abudawud", number: 2357, en: "When breaking the fast", ur: "افطار کے وقت" },
  { collection: "tirmidhi", number: 3513, en: "On Laylat al-Qadr", ur: "شبِ قدر میں" },
];

const QURAN = ["2:201", "23:118"];

export default function AsaanDuasPage() {
  return (
    <>
      <AsaanTitle en="Duas" ur="دعائیں" />
      <Suspense fallback={<AsaanLoading />}>
        <Duas />
      </Suspense>
      <p className="mt-8 text-lg text-[#3d4f45]">
        Hadith: the open Hadith API by Fawaz Ahmed (the source does not name the Urdu translator). Quran: Quran
        Foundation (Urdu: Fatah Muhammad Jalandhari, English: Saheeh International). Shown unaltered.
      </p>
    </>
  );
}

async function Duas() {
  const [hadith, verses] = await Promise.all([
    Promise.all(HADITH.map((h) => getHadith(h.collection, h.number).then((x) => ({ ...h, x })).catch(() => null))),
    getVerses(QURAN).catch(() => []),
  ]);

  return (
    <div className="grid gap-6">
      {hadith.map((h) =>
        h ? (
          <AsaanCard key={`${h.collection}${h.number}`}>
            <h2 className="text-3xl font-bold">{h.en}</h2>
            <p lang="ur" className="urdu-text text-3xl leading-[1.9] text-[#0f5132]">
              {h.ur}
            </p>
            <p lang="ar" dir="rtl" className="mt-4 font-[family-name:var(--nf-quran)] text-3xl leading-[2.1]">
              {h.x.arabic}
            </p>
            {h.x.urdu && (
              <p lang="ur" dir="rtl" className="urdu-text mt-4 text-2xl leading-[2]">
                {h.x.urdu}
              </p>
            )}
            {h.x.english && <p className="mt-4 text-xl leading-relaxed text-[#3d4f45]">{h.x.english}</p>}
            <p className="mt-4 text-lg font-semibold text-[#8a5a12]">
              {h.x.collection} {h.x.number}
              {h.x.grades.length > 0 && (
                <span className="block font-normal text-[#3d4f45]">
                  Grading: {h.x.grades.map((g) => `${g.name}: ${g.grade}`).join(" · ")}
                </span>
              )}
            </p>
          </AsaanCard>
        ) : null,
      )}

      {verses.length > 0 && (
        <>
          <h2 className="mt-2 text-3xl font-bold">
            From the Quran ·{" "}
            <span lang="ur" className="urdu-text font-normal text-[#0f5132]">
              قرآن سے
            </span>
          </h2>
          {verses.map((v) => (
            <AsaanCard key={v.key}>
              <p lang="ar" dir="rtl" translate="no" className="quran-text text-[2.25rem]">
                {v.textUthmani}
              </p>
              <p lang="ur" dir="rtl" className="urdu-text mt-4 text-2xl leading-[2]">
                {v.urdu}
              </p>
              <p className="mt-3 text-xl leading-relaxed text-[#3d4f45]">{v.translation}</p>
              <p className="mt-3 text-lg font-semibold text-[#8a5a12]">Quran {v.key}</p>
            </AsaanCard>
          ))}
        </>
      )}
    </div>
  );
}
