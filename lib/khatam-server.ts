import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { tokenMatches } from "@/lib/security";

/** Server helpers shared by the family khatam routes (app/api/khatam). */

export const CIRCLE_COLUMNS = "id, title, first_name, rounds_done, created_at";
export const JUZ_COLUMNS = "juz, first_name, status";

/** The open circle, or null when it does not exist or was closed. */
export async function openCircle(db: SupabaseClient, id: string) {
  return db.from("khatam_circles").select(CIRCLE_COLUMNS).eq("id", id).eq("status", "open").maybeSingle();
}

/** True when the key is the starter's key for this circle. */
export async function isStarter(db: SupabaseClient, id: string, token: string): Promise<boolean> {
  const { data } = await db.from("khatam_secrets").select("admin_token_hash").eq("circle_id", id).maybeSingle();
  return !!data && tokenMatches(token, data.admin_token_hash as string);
}

/** True when the key is the key given to whoever took this juz. */
export async function isReader(db: SupabaseClient, id: string, juz: number, token: string): Promise<boolean> {
  const { data } = await db
    .from("khatam_juz_secrets")
    .select("token_hash")
    .eq("circle_id", id)
    .eq("juz", juz)
    .maybeSingle();
  return !!data && tokenMatches(token, data.token_hash as string);
}
