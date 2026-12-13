import { apiError, limitVisitor } from "@/lib/api-response";
import {
  OFFLINE_PACK_PARTS,
  getOfflineEnglish,
  getOfflineIndopak,
  getOfflineMeta,
  getOfflineUrdu,
  getOfflineUthmani,
  type OfflinePackPart,
} from "@/lib/quran/offline-pack";

/**
 * GET /api/quran/offline-pack?part=meta|indopak|uthmani|ur|en
 * Serves one part of the unaltered Quran Foundation offline reading pack.
 * Cached for 1 day on CDN/browser and strictly expired within 7 days by the
 * Service Worker (Quran Foundation Developer Terms).
 */
export async function GET(request: Request) {
  const part = (new URL(request.url).searchParams.get("part") ?? "") as OfflinePackPart;
  if (!OFFLINE_PACK_PARTS.includes(part)) {
    return apiError(400, "invalid_input", "Choose a valid offline pack part: meta, indopak, uthmani, ur or en.");
  }

  const limited = await limitVisitor(request, "quran-offline-pack", 40, 60);
  if (limited) return limited;

  const headers = { "Cache-Control": "public, max-age=86400, s-maxage=86400" };

  try {
    if (part === "meta") return Response.json(await getOfflineMeta(), { headers });
    if (part === "indopak") return Response.json({ items: await getOfflineIndopak() }, { headers });
    if (part === "uthmani") return Response.json({ items: await getOfflineUthmani() }, { headers });
    if (part === "ur") return Response.json({ items: await getOfflineUrdu() }, { headers });
    return Response.json({ items: await getOfflineEnglish() }, { headers });
  } catch (error) {
    console.error(`[api] quran offline-pack (${part}): ${String(error instanceof Error ? error.message : error).slice(0, 200)}`);
    return apiError(502, "upstream_error", "Offline Quran data is temporarily unavailable. Please try again.");
  }
}
