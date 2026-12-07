import { database, limitVisitor, readBody, serverError } from "@/lib/api-response";
import { QuestionInput } from "@/lib/schemas";

const ANSWERED_LIMIT = 50;

/** GET /api/ask/questions: answered questions with their answers and teachers (newest first). */
export async function GET() {
  const db = database();
  if (db instanceof Response) return db;
  const { data, error } = await db
    .from("questions")
    .select(
      "id, night, first_name, body, status, created_at, answers(id, question_id, teacher_id, body, sources, created_at, teacher:teachers!inner(id, display_name, teacher_type, vetted, created_at))",
    )
    .eq("status", "answered")
    .order("created_at", { ascending: false })
    .limit(ANSWERED_LIMIT);
  if (error) return serverError("list answered", error);

  // Only answers by vetted teachers are shown, newest answer first.
  const questions = (data ?? [])
    .map((q) => ({
      ...q,
      answers: (q.answers ?? [])
        .filter((a) => (a.teacher as unknown as { vetted: boolean })?.vetted)
        .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))),
    }))
    .filter((q) => q.answers.length > 0);
  return Response.json({ questions }, { headers: { "Cache-Control": "no-store" } });
}

/** POST /api/ask/questions: anyone can ask (no account). 5 questions per 10 minutes per visitor. */
export async function POST(request: Request) {
  const db = database();
  if (db instanceof Response) return db;
  const limited = await limitVisitor(request, "ask-question", 5, 10 * 60);
  if (limited) return limited;
  const input = await readBody(request, QuestionInput);
  if (input instanceof Response) return input;
  const { data, error } = await db
    .from("questions")
    .insert(input)
    .select("id, night, first_name, body, status, created_at")
    .single();
  if (error) return serverError("create question", error);
  return Response.json({ question: data }, { status: 201 });
}
