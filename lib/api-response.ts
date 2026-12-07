import "server-only";
import type { z } from "zod";
import { rateLimit } from "@/lib/cache/redis";
import { clientKey } from "@/lib/client-key";
import { supabaseAdmin, supabaseConfigured } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Small helpers shared by the Route Handlers.
 * Errors always look like { error: { code, message } } (docs/technical-spec.md §4.2).
 */

export function apiError(status: number, code: string, message: string, headers?: HeadersInit): Response {
  return Response.json({ error: { code, message } }, { status, headers });
}

/** The database, or a 503 response when Supabase is not set up yet. */
export function database(): SupabaseClient | Response {
  const db = supabaseConfigured() ? supabaseAdmin() : null;
  return db ?? apiError(503, "not_configured", "The live database is not set up yet.");
}

/** Parses and validates a JSON body; returns a 400 response on failure. */
export async function readBody<T extends z.ZodType>(request: Request, schema: T): Promise<z.infer<T> | Response> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return apiError(400, "invalid_json", "The request could not be read.");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return apiError(400, "invalid_input", first?.message ?? "Some details are not valid.");
  }
  return parsed.data;
}

/** Per-visitor rate limit; returns a 429 response when exceeded. */
export async function limitVisitor(
  request: Request,
  bucket: string,
  limit: number,
  windowSeconds: number,
): Promise<Response | null> {
  const result = await rateLimit(`${bucket}:${clientKey(request)}`, limit, windowSeconds);
  if (result.ok) return null;
  return apiError(429, "rate_limited", "Too many requests. Please wait a little and try again.", {
    "Retry-After": String(result.retryAfter),
  });
}

/** Logs a database error without user data, and returns a generic 500. */
export function serverError(where: string, error: unknown): Response {
  const message = error && typeof error === "object" && "message" in error ? String(error.message) : String(error);
  console.error(`[api] ${where}: ${message.slice(0, 200)}`);
  return apiError(500, "server_error", "Something went wrong on our side. Please try again.");
}
