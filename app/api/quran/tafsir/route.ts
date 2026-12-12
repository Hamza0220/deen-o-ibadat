import { apiError, limitVisitor } from "@/lib/api-response";
import { getChapters } from "@/lib/quran/structure";
import { getTafsir } from "@/lib/quran/tonight";

/**
 * GET /api/quran/tafsir?key=2:255
 * English and Urdu tafsir of one ayah (Quran Foundation, shown unaltered),
 * for the per-ayah tafsir drawer in the mushaf reader and Tonight view.
 */
export async function GET(request: Request) {
  const key = new URL(request.url).searchParams.get("key") ?? "";
  const match = /^(\d{1,3}):(\d{1,3})$/.exec(key);
  if (!match) return apiError(400, "invalid_input", "That ayah reference is not valid.");

  const surah = Number(match[1]);
  const ayah = Number(match[2]);
  const chapter = (await getChapters()).find((c) => c.id === surah);
  if (!chapter || ayah < 1 || ayah > chapter.versesCount) {
    return apiError(404, "not_found", "That ayah does not exist.");
  }

  const limited = await limitVisitor(request, "quran-tafsir", 90, 60);
  if (limited) return limited;

  const validKey = `${surah}:${ayah}`;
  try {
    const [en, ur] = await Promise.all([
      getTafsir(validKey, "en").catch(() => null),
      getTafsir(validKey, "ur").catch(() => null),
    ]);
    return Response.json(
      { key: validKey, en, ur },
      // Browsers may keep it for a day (well inside the 7-day limit of the Developer Terms).
      { headers: { "Cache-Control": "public, max-age=86400" } },
    );
  } catch (error) {
    console.error(`[api] quran tafsir: ${String(error instanceof Error ? error.message : error).slice(0, 200)}`);
    return apiError(502, "upstream_error", "Tafsir is not available right now. Please try again.");
  }
}
