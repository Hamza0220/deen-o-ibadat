import { z } from "zod";
import { apiError, database, readBody, serverError } from "@/lib/api-response";
import { getQafPassage, QafError } from "@/lib/qaf";
import { currentTeacher } from "@/lib/teacher-session";

const Body = z.object({
  questionId: z.string().uuid(),
  body: z.string().trim().min(2, "Answer must be between 2 and 2,000 characters.").max(2000, "Answer must be between 2 and 2,000 characters."),
  // Only passage ids come from the browser. The server reads each passage from
  // Qaf itself, so the stored text is exactly what Qaf publishes.
  sourceIds: z.array(z.string().uuid()).max(3, "Attach up to 3 sources.").default([]),
});

/** POST /api/ask/answers: a signed-in teacher answers an open question. */
export async function POST(request: Request) {
  const db = database();
  if (db instanceof Response) return db;
  const teacher = await currentTeacher(db);
  if (!teacher) return apiError(401, "signed_out", "Please sign in again.");
  const input = await readBody(request, Body);
  if (input instanceof Response) return input;

  let sources;
  try {
    sources = await Promise.all([...new Set(input.sourceIds)].map((id) => getQafPassage(id)));
  } catch (error) {
    const message = error instanceof QafError ? error.message : "A source could not be checked.";
    return apiError(502, "source_failed", `${message} Remove it or try again.`);
  }

  // Claim the question first, so two teachers can't answer it at the same time.
  const { data: claimed, error: claimError } = await db
    .from("questions")
    .update({ status: "answered" })
    .eq("id", input.questionId)
    .eq("status", "open")
    .select("id")
    .maybeSingle();
  if (claimError) return serverError("claim question", claimError);
  if (!claimed) return apiError(404, "not_open", "This question is no longer open.");

  const { data, error } = await db
    .from("answers")
    .insert({ question_id: input.questionId, teacher_id: teacher.id, body: input.body, sources })
    .select("id, question_id, teacher_id, body, sources, created_at")
    .single();
  if (error) {
    await db.from("questions").update({ status: "open" }).eq("id", input.questionId);
    return serverError("create answer", error);
  }
  return Response.json({ answer: data }, { status: 201 });
}
