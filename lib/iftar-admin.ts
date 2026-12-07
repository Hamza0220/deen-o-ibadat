import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { tokenMatches } from "@/lib/security";

/** True when `token` is the admin token of this iftar (constant-time compare). */
export async function isEventAdmin(db: SupabaseClient, eventId: string, token: unknown): Promise<boolean> {
  if (typeof token !== "string") return false;
  const { data, error } = await db
    .from("iftar_event_secrets")
    .select("admin_token_hash")
    .eq("event_id", eventId)
    .maybeSingle();
  if (error || !data) return false;
  return tokenMatches(token, data.admin_token_hash as string);
}

/** Earliest date we accept for a new event: yesterday in UTC, so every time zone can pick "today". */
export function earliestEventDate(): string {
  return new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export const EVENT_COLUMNS = "id, title, event_date, event_time, area, headcount, status, created_at";
export const SIGNUP_COLUMNS = "id, event_id, first_name, category, plates, note, created_at";
