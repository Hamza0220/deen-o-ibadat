import "server-only";
import { cached } from "@/lib/cache/redis";

/**
 * Quran content API client (server only).
 *
 * - With QF_CLIENT_ID and QF_CLIENT_SECRET set: the official Quran Foundation
 *   Content API (OAuth2 Client Credentials, headers x-auth-token + x-client-id).
 *   Docs: https://api-docs.quran.foundation/docs/quickstart/
 * - Without them: the old public api.quran.com endpoint, which Quran
 *   Foundation marks as DEPRECATED. Used only while designing locally.
 *
 * Both serve the same v4 paths, so the rest of the app does not care which
 * one answers. The client secret never reaches the browser.
 */

/**
 * Cache lifetime for all Quran Foundation content. Developer Terms: content
 * must not be cached longer than 1 week, so it refreshes daily and expires in 7 days.
 */
export const QF_CACHE_LIFE = { revalidate: 60 * 60 * 24, expire: 60 * 60 * 24 * 7 } as const;

type QfEnv = "production" | "prelive";

const QF_HOSTS: Record<QfEnv, { auth: string; api: string }> = {
  production: {
    auth: "https://oauth2.quran.foundation",
    api: "https://apis.quran.foundation/content/api/v4",
  },
  prelive: {
    auth: "https://prelive-oauth2.quran.foundation",
    api: "https://apis-prelive.quran.foundation/content/api/v4",
  },
};

const DEPRECATED_PUBLIC_API = "https://api.quran.com/api/v4";

// Granular read scopes for new Backend/server apps; older credentials hold "content".
const GRANULAR_SCOPES = [
  "content.quran.read",
  "content.translations.read",
  "content.tafsirs.read",
  "content.audio.read",
  "content.metadata.read",
].join(" ");

type TokenCache = { token: string; expiresAt: number; scope: string };
let tokenCache: TokenCache | null = null;

function qfConfig() {
  const clientId = process.env.QF_CLIENT_ID?.trim();
  const clientSecret = process.env.QF_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;
  const env: QfEnv = process.env.QF_ENV?.trim() === "prelive" ? "prelive" : "production";
  return { clientId, clientSecret, env, hosts: QF_HOSTS[env] };
}

/** Which source is answering (shown in credits and useful when debugging). */
export function quranSource(): "quran-foundation" | "public-deprecated" {
  return qfConfig() ? "quran-foundation" : "public-deprecated";
}

async function requestToken(scope: string): Promise<Response> {
  const cfg = qfConfig()!;
  const basic = Buffer.from(`${cfg.clientId}:${cfg.clientSecret}`).toString("base64");
  return fetch(`${cfg.hosts.auth}/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "client_credentials", scope }),
    cache: "no-store",
  });
}

/** Gets (and caches) an access token. Tries granular scopes, then "content". */
async function getAccessToken(forceNew = false): Promise<string> {
  const now = Date.now();
  if (!forceNew && tokenCache && tokenCache.expiresAt - 60_000 > now) return tokenCache.token;

  const scopesToTry = tokenCache?.scope ? [tokenCache.scope] : [GRANULAR_SCOPES, "content"];
  let lastError = "";
  for (const scope of scopesToTry) {
    const res = await requestToken(scope);
    if (res.ok) {
      const body = (await res.json()) as { access_token: string; expires_in?: number };
      tokenCache = {
        token: body.access_token,
        expiresAt: now + (body.expires_in ?? 3600) * 1000,
        scope,
      };
      return body.access_token;
    }
    // Never log the secret or the token; the status and error type are enough.
    lastError = `${res.status} ${await res.text().catch(() => "")}`.slice(0, 200);
  }
  throw new Error(`Quran Foundation token request failed: ${lastError}`);
}

export type QueryParams = Record<string, string | number | boolean | undefined>;

function buildQuery(params?: QueryParams): string {
  if (!params) return "";
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

/**
 * GET a v4 content path, e.g. quranGet("/verses/by_key/2:185", { fields: "text_uthmani" }).
 * Answers come from the shared Redis cache when possible (kept 1 day, well
 * inside the 7-day limit of the Developer Terms); otherwise from the API.
 */
export async function quranGet<T>(path: string, params?: QueryParams): Promise<T> {
  const cfg = qfConfig();
  const query = buildQuery(params);
  const source = cfg ? cfg.env : "public";
  return cached(`qf:v1:${source}:${path}${query}`, QF_CACHE_LIFE.revalidate, () => fetchFromSource<T>(path, query));
}

/**
 * GET without the Redis cache, for whole-Quran files (about 1 MB each, above
 * Redis's value limit). Callers must cache the result themselves ("use cache"
 * with QF_CACHE_LIFE), so the 7-day limit still holds.
 */
export async function quranGetLarge<T>(path: string, params?: QueryParams): Promise<T> {
  return fetchFromSource<T>(path, buildQuery(params));
}

/** Calls the API directly. Retries once with a fresh token on 401, as the Quran Foundation docs advise. */
async function fetchFromSource<T>(path: string, query: string): Promise<T> {
  const cfg = qfConfig();

  if (!cfg) {
    const res = await fetch(`${DEPRECATED_PUBLIC_API}${path}${query}`);
    if (!res.ok) throw new Error(`Quran API ${res.status} for ${path}`);
    return (await res.json()) as T;
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    const token = await getAccessToken(attempt > 0);
    const res = await fetch(`${cfg.hosts.api}${path}${query}`, {
      headers: { "x-auth-token": token, "x-client-id": cfg.clientId },
    });
    if (res.status === 401 && attempt === 0) continue;
    if (!res.ok) throw new Error(`Quran Foundation API ${res.status} for ${path}`);
    return (await res.json()) as T;
  }
  throw new Error(`Quran Foundation API unauthorised for ${path}`);
}
