import { z } from "zod";
import { rateLimit } from "@/lib/cache/redis";
import { clientKey } from "@/lib/client-key";
import { QafError, searchQaf, type QafGenre } from "@/lib/qaf";

/**
 * POST /api/qaf/search  { query, scope? }
 * Searches the Qaf classical library on the server, so the API key never
 * reaches the browser. Each visitor gets 15 searches an hour; repeated queries
 * come from the 7-day Redis cache and do not use Qaf's weekly allowance.
 */

const SCOPES: Record<string, QafGenre[] | undefined> = {
  all: undefined,
  tafsir: ["quran-commentary"],
  hadith: ["hadith-collections", "hadith-commentary"],
};

const Body = z.object({
  query: z.string().trim().min(2).max(300),
  scope: z.enum(["all", "tafsir", "hadith"]).default("all"),
});

const PER_VISITOR_PER_HOUR = 15;

export async function POST(request: Request) {
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await request.json());
  } catch {
    return Response.json({ error: "Type a search of 2 to 300 characters." }, { status: 400 });
  }

  const limit = await rateLimit(`qaf-search:${clientKey(request)}`, PER_VISITOR_PER_HOUR, 60 * 60);
  if (!limit.ok) {
    return Response.json(
      { error: "You have searched a lot this hour. Please try again a little later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  try {
    const results = await searchQaf(body.query, { limit: 6, genres: SCOPES[body.scope] });
    return Response.json({ results }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof QafError) {
      // "No books match" is an empty result for the reader, not an error.
      if (error.status === 400) return Response.json({ results: [] });
      const headers: Record<string, string> = error.retryAfter ? { "Retry-After": String(error.retryAfter) } : {};
      return Response.json({ error: error.message }, { status: error.status, headers });
    }
    return Response.json({ error: "The library search failed. Please try again." }, { status: 500 });
  }
}
