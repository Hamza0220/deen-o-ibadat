import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Browser side of Supabase. Uses only the public anon key, so it can read just
 * what row-level security allows. Used for Realtime updates; every write goes
 * through our own API routes.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

/** True when the live database is set up (values are baked in at build time). */
export const LIVE_BACKEND = Boolean(url && anonKey);

let client: SupabaseClient | null = null;

export function browserSupabase(): SupabaseClient | null {
  if (!LIVE_BACKEND || typeof window === "undefined") return null;
  client ??= createClient(url!, anonKey!, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

/**
 * Calls `onChange` when any of `tables` changes (Supabase Realtime), and also
 * every `pollSeconds` as a fallback for rows Realtime can't deliver (for
 * example open questions, which the public is not allowed to read).
 */
export function subscribeToTables(
  name: string,
  tables: string[],
  onChange: () => void,
  { filter, pollSeconds = 30 }: { filter?: string; pollSeconds?: number } = {},
): () => void {
  const supabase = browserSupabase();
  if (!supabase) return () => undefined;
  let channel = supabase.channel(`${name}-${Math.random().toString(36).slice(2, 8)}`);
  for (const table of tables) {
    channel = channel.on("postgres_changes", { event: "*", schema: "public", table, ...(filter ? { filter } : {}) }, () =>
      onChange(),
    );
  }
  channel.subscribe();
  const timer = window.setInterval(() => {
    if (document.visibilityState === "visible") onChange();
  }, pollSeconds * 1000);
  return () => {
    window.clearInterval(timer);
    void supabase.removeChannel(channel);
  };
}
