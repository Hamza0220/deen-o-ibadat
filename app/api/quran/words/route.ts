import { apiError, limitVisitor } from "@/lib/api-response";
import { getChapters } from "@/lib/quran/structure";
import { getVerseWords } from "@/lib/quran/words";

/**
 * GET /api/quran/words?key=2:255
 * Word-by-word Urdu and English meanings of one ayah (Quran Foundation),
 * for the tap-a-word sheet in the mushaf reader.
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

  // Answers are cached, so this only guards against scripted floods.
  const limited = await limitVisitor(request, "quran-words", 120, 60);
  if (limited) return limited;

  try {
    const words = await getVerseWords(`${surah}:${ayah}`);
    return Response.json(
      { key: `${surah}:${ayah}`, words },
      // Browsers may keep it for a day (well inside the 7-day limit of the Developer Terms).
      { headers: { "Cache-Control": "public, max-age=86400" } },
    );
  } catch (error) {
    console.error(`[api] quran words: ${String(error instanceof Error ? error.message : error).slice(0, 200)}`);
    return apiError(502, "upstream_error", "Word meanings are not available right now. Please try again.");
  }
}
