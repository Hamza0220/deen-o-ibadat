import "server-only";
import { Redis } from "@upstash/redis";

/**
 * Shared Redis cache (Upstash, REST). Server only.
 *
 * Next's "use cache" keeps results in the memory of one server instance, so a
 * fresh serverless instance would call the Quran Foundation API again. Redis is
 * shared by every instance, so a page fetched once is fast for everyone.
 *
 * The cache is optional: without UPSTASH_* variables, or if Redis is down,
 * every helper falls back to calling the source directly.
 */

let client: Redis | null | undefined;

function redis(): Redis | null {
  if (client !== undefined) return client;
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  client = url && token ? new Redis({ url, token }) : null;
  return client;
}

/** Logs a Redis problem once per minute at most (never logs keys or tokens). */
let lastWarn = 0;
function warn(action: string, error: unknown) {
  const now = Date.now();
  if (now - lastWarn < 60_000) return;
  lastWarn = now;
  const message = error instanceof Error ? error.message : String(error);
  console.warn(`[redis] ${action} failed, using the source directly: ${message.slice(0, 120)}`);
}

/**
 * Returns the cached value for `key`, or runs `load`, stores the result for
 * `ttlSeconds` and returns it. Errors from `load` are never cached.
 */
export async function cached<T>(key: string, ttlSeconds: number, load: () => Promise<T>): Promise<T> {
  const db = redis();
  if (!db) return load();

  try {
    const hit = await db.get<T>(key);
    if (hit !== null && hit !== undefined) return hit;
  } catch (error) {
    warn("read", error);
    return load();
  }

  const value = await load();
  // Awaited on purpose: a serverless function may stop right after it answers,
  // which would drop a background write. A failed write never breaks the page.
  try {
    await db.set(key, value, { ex: ttlSeconds });
  } catch (error) {
    warn("write", error);
  }
  return value;
}
