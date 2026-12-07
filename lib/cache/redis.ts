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
 * Fixed-window counter: allows `limit` hits per `windowSeconds` for `key`.
 * Used to protect paid or limited APIs (QAF searches) and public write routes.
 * Without Redis it allows the request, so local development still works.
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<{ ok: boolean; retryAfter: number }> {
  const db = redis();
  if (!db) return { ok: true, retryAfter: 0 };
  try {
    const bucket = Math.floor(Date.now() / 1000 / windowSeconds);
    const redisKey = `rl:v1:${key}:${bucket}`;
    const count = await db.incr(redisKey);
    if (count === 1) await db.expire(redisKey, windowSeconds);
    const retryAfter = (bucket + 1) * windowSeconds - Math.floor(Date.now() / 1000);
    return { ok: count <= limit, retryAfter };
  } catch (error) {
    warn("rate limit", error);
    return { ok: true, retryAfter: 0 };
  }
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
