import "server-only";
import { cacheLife } from "next/cache";
import { QF_CACHE_LIFE, quranGet } from "@/lib/quran/api";
import { groupOf, type TajweedPiece } from "./tajweed-rules";

/**
 * Tajweed-coloured text of one ayah from Quran Foundation. The markup is read as tags and text, never rendered
 * as HTML: the letters are kept exactly as given and only grouped into coloured runs. The ayah-number sign at
 * the end is dropped (the card shows the number itself).
 */
export async function getTajweed(key: string): Promise<TajweedPiece[] | null> {
  "use cache";
  cacheLife(QF_CACHE_LIFE);
  const data = await quranGet<{ verse: { text_uthmani_tajweed?: string } }>(`/verses/by_key/${key}`, {
    fields: "text_uthmani_tajweed",
  });
  const marked = data.verse.text_uthmani_tajweed;
  return marked ? parseTajweed(marked) : null;
}

export function parseTajweed(marked: string): TajweedPiece[] {
  const pieces: TajweedPiece[] = [];
  let group: TajweedPiece["group"] = null;
  let inEndSign = false;

  for (const part of marked.split(/(<[^>]*>)/)) {
    if (!part) continue;
    if (part.startsWith("<")) {
      const open = part.match(/^<tajweed\s+class=["']?([\w-]+)["']?\s*>$/);
      if (open) group = groupOf(open[1]);
      else if (part.startsWith("</tajweed")) group = null;
      else if (/^<span\s+class=["']?end["']?\s*>$/.test(part)) inEndSign = true;
      else if (part.startsWith("</span")) inEndSign = false;
      continue; // any other tag is markup, not text
    }
    if (inEndSign) continue;
    const last = pieces.at(-1);
    if (last && last.group === group) last.text += part;
    else pieces.push({ text: part, group });
  }

  // Trim the space left where the ayah-number sign was.
  const last = pieces.at(-1);
  if (last) last.text = last.text.trimEnd();
  return pieces.filter((piece) => piece.text.length > 0);
}
