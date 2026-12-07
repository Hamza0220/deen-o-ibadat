import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { hashToken, newToken } from "@/lib/security";

/**
 * Teacher sign-in session (docs/technical-spec.md §10): an httpOnly, Secure,
 * SameSite=Lax cookie holding a random token; only its hash is stored in the
 * private teacher_sessions table. Sessions last 12 hours.
 */

const COOKIE = "dio_teacher";
const SESSION_HOURS = 12;

export type SessionTeacher = { id: string; display_name: string; teacher_type: "qari" | "hafiz" | "alim" };

export async function startTeacherSession(db: SupabaseClient, teacherId: string): Promise<void> {
  const token = newToken();
  const expires = new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000);
  const { error } = await db
    .from("teacher_sessions")
    .insert({ token_hash: hashToken(token), teacher_id: teacherId, expires_at: expires.toISOString() });
  if (error) throw error;
  // Tidy old sessions now and then (cheap, best effort).
  await db.from("teacher_sessions").delete().lt("expires_at", new Date().toISOString());

  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

/** The signed-in, vetted teacher, or null. */
export async function currentTeacher(db: SupabaseClient): Promise<SessionTeacher | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const { data, error } = await db
    .from("teacher_sessions")
    .select("expires_at, teachers!inner(id, display_name, teacher_type, vetted)")
    .eq("token_hash", hashToken(token))
    .maybeSingle();
  if (error || !data) return null;
  if (new Date(data.expires_at as string).getTime() <= Date.now()) return null;
  const teacher = data.teachers as unknown as SessionTeacher & { vetted: boolean };
  if (!teacher?.vetted) return null;
  return { id: teacher.id, display_name: teacher.display_name, teacher_type: teacher.teacher_type };
}

export async function endTeacherSession(db: SupabaseClient): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token && token.length <= 100) await db.from("teacher_sessions").delete().eq("token_hash", hashToken(token));
  store.delete(COOKIE);
}
