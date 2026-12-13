import { redirect } from "next/navigation";
import { apiError } from "@/lib/api-response";
import { getVersePage } from "@/lib/quran/mushaf";
import { DEFAULT_MUSHAF, getMushafConfig } from "@/lib/quran/mushaf-config";
import { getChapters } from "@/lib/quran/structure";

/**
 * GET /api/quran/goto?key=2:255&layout=indopak-16
 * Opens the mushaf page that holds this ayah, in the reader's layout.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const match = /^(\d{1,3}):(\d{1,3})$/.exec(params.get("key") ?? "");
  const config = getMushafConfig(params.get("layout") ?? "") ?? getMushafConfig(DEFAULT_MUSHAF)!;
  if (!match) return apiError(400, "invalid_input", "That ayah reference is not valid.");

  const [surah, ayah] = [Number(match[1]), Number(match[2])];
  const chapter = (await getChapters()).find((c) => c.id === surah);
  if (!chapter || ayah < 1 || ayah > chapter.versesCount) return apiError(404, "not_found", "That ayah does not exist.");

  const page = await getVersePage(config.key, `${surah}:${ayah}`).catch(() => null);
  if (!page) return apiError(502, "upstream_error", "That page could not be found right now. Please try again.");
  redirect(`/quran/${config.key}/${page}#ayah-${surah}-${ayah}`);
}
