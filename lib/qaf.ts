import "server-only";
import { createHash } from "node:crypto";
import { cached, rateLimit } from "@/lib/cache/redis";

/**
 * Qaf API client (classical Arabic Islamic books). Server only: the key must
 * never reach a browser (docs.qaf.ai/reference).
 *
 * - Passage text is shown exactly as Qaf returns it, with book, author, printed
 *   page and a link to the passage on Qaf. We never translate or summarise it.
 * - Every search is cached in Redis for 7 days, so the same query costs one
 *   search per week at most.
 * - Our own limits stay under Qaf's: 60 requests a minute per account and a
 *   weekly search allowance (2,500 on our plan, shared with the MCP server).
 */

const BASE_URL = "https://api.qaf.ai/v1";
const CACHE_SECONDS = 7 * 24 * 60 * 60;
const TIMEOUT_MS = 12_000;

/** Kept below Qaf's limits so a burst never locks the account. */
const MINUTE_LIMIT = 50;
const WEEK_LIMIT = 2_300;

export type QafPassage = {
  id: string;
  /** "Book — Author, vol. X, p. Y" as Qaf writes it. */
  title: string;
  /** The passage on Qaf. Cite this. */
  url: string;
  /** The printed page in the Turath reader. */
  turathUrl: string;
  /** Arabic text as printed in the edition, unaltered. */
  text: string;
  pages: { vol: string | null; page: number | null }[];
  book: { id: string; title: string; titleArabic: string };
  author: { id: number; name: string; nameArabic: string };
};

export type QafGenre =
  | "quran-commentary"
  | "hadith-commentary"
  | "hadith-collections"
  | "spirituality-etiquette-and-remembrances";

export type QafSearchOptions = {
  limit?: number;
  genres?: QafGenre[];
  /** Only authors who died before this Hijri year (classical scholars). */
  diedBeforeAH?: number;
};

export class QafError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly retryAfter = 0,
  ) {
    super(message);
    this.name = "QafError";
  }
}

export function qafConfigured(): boolean {
  return Boolean(process.env.QAF_API_KEY?.trim());
}

/**
 * Removes vowel marks and Quranic annotation signs so a verse matches the way
 * classical books quote it. Used only to build a search query, never for display.
 */
export function plainArabicQuery(text: string): string {
  return text
    .replace(/ٱ/g, "ا") // alef wasla → alef
    .replace(/[ؐ-ًؚ-ٰٟۖ-ۭ࣓-ࣿ]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function apiKey(): string {
  const value = process.env.QAF_API_KEY?.trim();
  if (!value) throw new QafError("Classical sources are not set up yet.", 503);
  return value;
}

/** Guards our own quota before each real call (cached hits skip this). */
async function guardQuota(isSearch: boolean): Promise<void> {
  const minute = await rateLimit("qaf:minute", MINUTE_LIMIT, 60);
  if (!minute.ok) throw new QafError("The library is busy. Please try again in a minute.", 429, minute.retryAfter);
  if (!isSearch) return;
  const week = await rateLimit("qaf:week", WEEK_LIMIT, 7 * 24 * 60 * 60);
  if (!week.ok) {
    throw new QafError("This week's library searches are used up. Saved results still work.", 429, week.retryAfter);
  }
}

async function qafFetch<T>(path: string, init: RequestInit, isSearch: boolean): Promise<T> {
  const token = apiKey();
  await guardQuota(isSearch);
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch {
    throw new QafError("The classical library could not be reached. Please try again.", 503);
  }

  if (response.ok) return (await response.json()) as T;

  const retryAfter = Number(response.headers.get("retry-after")) || 0;
  // Log the status and Qaf's request id only (never the key or the query).
  console.warn(`[qaf] ${path.split("?")[0]} → ${response.status} (request ${response.headers.get("x-request-id") ?? "?"})`);
  if (response.status === 429) throw new QafError("The library is busy. Please try again shortly.", 429, retryAfter);
  if (response.status === 401 || response.status === 403) throw new QafError("Classical sources are unavailable right now.", 503);
  if (response.status === 404) throw new QafError("That passage was not found.", 404);
  if (response.status === 400) throw new QafError("No books match this search.", 400);
  throw new QafError("The classical library could not answer. Please try again.", 503);
}

/** Keeps only the fields we show, so Redis stores less. */
function trim(p: QafPassage): QafPassage {
  return {
    id: p.id,
    title: p.title,
    url: p.url,
    turathUrl: p.turathUrl,
    text: p.text,
    pages: p.pages,
    book: { id: p.book.id, title: p.book.title, titleArabic: p.book.titleArabic },
    author: { id: p.author.id, name: p.author.name, nameArabic: p.author.nameArabic },
  };
}

/** Searches the Qaf library. Results are cached for 7 days per exact request. */
export async function searchQaf(query: string, options: QafSearchOptions = {}): Promise<QafPassage[]> {
  const cleanQuery = query.replace(/\s+/g, " ").trim().slice(0, 500);
  if (cleanQuery.length < 2) throw new QafError("Type at least two letters to search.", 400);

  const limit = Math.min(Math.max(options.limit ?? 5, 1), 10);
  const filters: Record<string, unknown> = {};
  if (options.genres?.length) filters.genres = options.genres;
  if (options.diedBeforeAH) filters.deathYearAH = { lt: options.diedBeforeAH };
  const body = { query: cleanQuery, limit, ...(Object.keys(filters).length ? { filters } : {}) };

  const hash = createHash("sha256").update(JSON.stringify(body)).digest("hex").slice(0, 32);
  return cached(`qaf:v1:search:${hash}`, CACHE_SECONDS, async () => {
    const data = await qafFetch<{ results: QafPassage[] }>("/search", { method: "POST", body: JSON.stringify(body) }, true);
    return data.results.map(trim);
  });
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isQafId(id: string): boolean {
  return UUID.test(id);
}

/** Reads one passage by id (does not count against the weekly search allowance). */
export async function getQafPassage(id: string): Promise<QafPassage> {
  if (!isQafId(id)) throw new QafError("That passage was not found.", 404);
  return cached(`qaf:v1:passage:${id.toLowerCase()}`, CACHE_SECONDS, async () =>
    trim(await qafFetch<QafPassage>(`/passages/${id}`, { method: "GET" }, false)),
  );
}
