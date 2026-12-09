import type { ReactNode } from "react";
import { SourcedHadith } from "@/components/hadith/SourcedHadith";
import { getHadith, type HadithCollection } from "@/lib/hadith";

/**
 * Sehri and iftar: the hadith about them, each from its source with its grading, shown unaltered. The words of a
 * dua are only ever the source's. Where scholars grade a narration weak, the grading is shown beside it so the
 * reader knows exactly what it is. Interface words are ours. Please have this reviewed by a scholar.
 */

type Ref = { collection: HadithCollection; number: number };

const SEHRI: Ref[] = [{ collection: "bukhari", number: 1923 }];
const IFTAR: Ref[] = [
  { collection: "abudawud", number: 2357 },
  { collection: "abudawud", number: 2358 },
  { collection: "ibnmajah", number: 1753 },
];
const GOOD: Ref[] = [
  { collection: "tirmidhi", number: 807 },
  { collection: "bukhari", number: 1903 },
];

async function Group({ title, urdu, refs, color }: { title: string; urdu: string; refs: Ref[]; color: string }) {
  const list = await Promise.all(refs.map((r) => getHadith(r.collection, r.number).catch(() => null)));
  if (!list.some(Boolean)) return null;
  return (
    <article className="overflow-hidden rounded-[var(--radius-card)]">
      <header className="px-5 py-3 text-white sm:px-7" style={{ background: color }}>
        <p className="font-display-tight text-xl font-semibold">
          {title}{" "}
          <span lang="ur" className="urdu-text text-lg font-normal">
            {urdu}
          </span>
        </p>
      </header>
      <div className="grid gap-5 bg-[color-mix(in_oklab,var(--accent)_6%,transparent)] p-4 sm:p-6 lg:grid-cols-2 lg:items-start">
        {list.map((h) => (h ? <SourcedHadith key={`${h.collection}${h.number}`} hadith={h} /> : null)) as ReactNode}
      </div>
    </article>
  );
}

/** Sehri and iftar, for Ramadan */
export async function RamadanDuas() {
  return (
    <section id="ramadan-duas" aria-labelledby="ramadan-duas-title" className="mb-12 scroll-mt-24">
      <h2 id="ramadan-duas-title" className="font-display-tight text-3xl font-semibold">
        Sehri and iftar{" "}
        <span lang="ur" dir="rtl" className="urdu-text text-2xl font-normal text-muted">
          سحری اور افطار
        </span>
      </h2>
      <p className="mb-5 mt-1 max-w-3xl text-muted">
        What the hadith say about the pre-dawn meal and about breaking the fast, with the gradings of the named scholars.
        Read the grading beside each one.
      </p>
      <div className="grid gap-6">
        <Group title="Sehri" urdu="سحری" refs={SEHRI} color="#3d2f72" />
        <Group title="Iftar: the dua and its reward" urdu="افطار" refs={IFTAR} color="#d9962b" />
        <Group title="Feeding the fasting, and guarding the fast" urdu="روزہ دار کا خیال" refs={GOOD} color="#1f9d6b" />
      </div>
    </section>
  );
}
