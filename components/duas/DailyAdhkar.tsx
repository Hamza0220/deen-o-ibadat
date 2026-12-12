import { SourcedHadith } from "@/components/hadith/SourcedHadith";
import { ADHKAR_GROUPS } from "@/lib/adhkar";
import { getHadith } from "@/lib/hadith";
import { DuaFilter, type DuaFilterItem } from "./DuaFilter";

/**
 * Morning and evening adhkar, adhkar after the prayer, and Dua al-Qunoot. Every hadith is read from the source with
 * its grading and shown unaltered. A hadith that cannot be loaded is left out, never replaced by our own words.
 */
export async function DailyAdhkar() {
  const items: DuaFilterItem[] = await Promise.all(
    ADHKAR_GROUPS.map(async (group) => {
      const list = await Promise.all(group.refs.map((r) => getHadith(r.collection, r.number).catch(() => null)));
      return {
        id: group.id,
        en: group.en,
        ur: group.ur,
        note: group.note,
        keywords: group.keywords,
        color: group.color,
        children: list.map((h) => (h ? <SourcedHadith key={`${h.collection}${h.number}`} hadith={h} /> : null)),
      };
    }),
  );

  if (items.every((i) => (i.children as unknown[]).every((c) => c === null))) {
    return <p className="neu-inset p-6 text-sm text-muted">The adhkar could not be loaded. Please try again.</p>;
  }
  return <DuaFilter items={items} />;
}
