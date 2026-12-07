import { apiError, database, serverError } from "@/lib/api-response";
import { currentTeacher } from "@/lib/teacher-session";

/** GET /api/ask/teacher/questions: open questions (oldest first) and this teacher's answers. */
export async function GET() {
  const db = database();
  if (db instanceof Response) return db;
  const teacher = await currentTeacher(db);
  if (!teacher) return apiError(401, "signed_out", "Please sign in again.");

  const [open, mine] = await Promise.all([
    db
      .from("questions")
      .select("id, night, first_name, body, status, created_at")
      .eq("status", "open")
      .order("created_at", { ascending: true })
      .limit(100),
    db
      .from("answers")
      .select("id, question_id, teacher_id, body, sources, created_at, question:questions(id, night, first_name, body, status, created_at)")
      .eq("teacher_id", teacher.id)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);
  if (open.error || mine.error) return serverError("teacher questions", open.error ?? mine.error);
  const answers = (mine.data ?? []).map((a) => ({ ...a, teacher: { ...teacher, vetted: true, created_at: "" } }));
  return Response.json({ teacher, questions: open.data, answers }, { headers: { "Cache-Control": "no-store" } });
}
