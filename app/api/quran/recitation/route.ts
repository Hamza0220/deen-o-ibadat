import { apiError, limitVisitor } from "@/lib/api-response";
import { getRecitationRange, getReciters } from "@/lib/quran/recitation";
import { getJuzAudio } from "@/lib/quran/tonight";

/**
 * Recitation audio in the reciter the reader chose (Quran Foundation, a human voice, never text-to-speech).
 * - GET /api/quran/recitation?list=1                     the reciters on offer
 * - GET /api/quran/recitation?reciter=3&from=1:1&to=1:7  ayat of a mushaf page, with word timings
 * - GET /api/quran/recitation?reciter=3&juz=1            a whole juz (Tonight's recitation)
 */
const KEY = /^(\d{1,3}):(\d{1,3})$/;

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;

  // Answers are cached, so this only guards against scripted floods.
  const limited = await limitVisitor(request, "quran-recitation", 60, 60);
  if (limited) return limited;

  // Browsers may keep answers for a day (well inside the 7-day limit of the Developer Terms).
  const headers = { "Cache-Control": "public, max-age=86400" };

  try {
    const reciters = await getReciters();
    if (params.get("list")) return Response.json({ reciters }, { headers });

    const reciter = Number(params.get("reciter"));
    if (!reciters.some((r) => r.id === reciter)) return apiError(400, "invalid_input", "That reciter is not available.");

    const juz = params.get("juz");
    if (juz !== null) {
      const n = Number(juz);
      if (!Number.isInteger(n) || n < 1 || n > 30) return apiError(400, "invalid_input", "That juz is not valid.");
      return Response.json({ tracks: await getJuzAudio(n, reciter) }, { headers });
    }

    const from = params.get("from") ?? "";
    const to = params.get("to") ?? "";
    if (!KEY.test(from) || !KEY.test(to)) return apiError(400, "invalid_input", "That ayah range is not valid.");
    const [fs, fa] = from.split(":").map(Number);
    const [ts, ta] = to.split(":").map(Number);
    // A mushaf page never spans more than a few surahs; anything bigger is not a page.
    if (fs > ts || (fs === ts && fa > ta) || ts - fs > 6) {
      return apiError(400, "invalid_input", "That ayah range is not valid.");
    }
    return Response.json({ ayat: await getRecitationRange(from, to, reciter, true) }, { headers });
  } catch (error) {
    console.error(`[api] quran recitation: ${String(error instanceof Error ? error.message : error).slice(0, 200)}`);
    return apiError(502, "upstream_error", "Recitation is not available right now. Please try again.");
  }
}
