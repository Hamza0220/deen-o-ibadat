import { database } from "@/lib/api-response";
import { currentTeacher } from "@/lib/teacher-session";

/** GET /api/ask/teacher/me: the signed-in teacher, or { teacher: null }. */
export async function GET() {
  const db = database();
  if (db instanceof Response) return db;
  const teacher = await currentTeacher(db);
  return Response.json({ teacher }, { headers: { "Cache-Control": "no-store" } });
}
