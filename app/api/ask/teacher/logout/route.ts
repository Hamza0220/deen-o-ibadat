import { database } from "@/lib/api-response";
import { endTeacherSession } from "@/lib/teacher-session";

/** POST /api/ask/teacher/logout: ends the session and clears the cookie. */
export async function POST() {
  const db = database();
  if (db instanceof Response) return db;
  await endTeacherSession(db);
  return new Response(null, { status: 204 });
}
