import { apiError, limitVisitor } from "@/lib/api-response";
import { searchQuran } from "@/lib/quran/search";

/**
 * GET /api/quran/search?q=sabr
 * Searches the Quran in Arabic, Urdu and English (Quran Foundation text).
 * A reference like "2:255" returns that ayah.
 */
export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim();
  if (q.length < 2 || q.length > 80) {
    return apiError(400, "invalid_input", "Type between 2 and 80 characters to search.");
  }

  const limited = await limitVisitor(request, "quran-search", 30, 60);
  if (limited) return limited;

  try {
    const result = await searchQuran(q);
    // Browsers may keep an answer for an hour (well inside the 7-day limit of the Developer Terms).
    return Response.json(result, { headers: { "Cache-Control": "public, max-age=3600" } });
  } catch (error) {
    console.error(`[api] quran search: ${String(error instanceof Error ? error.message : error).slice(0, 200)}`);
    return apiError(502, "upstream_error", "Search is not available right now. Please try again.");
  }
}
