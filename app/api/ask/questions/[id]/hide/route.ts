import { z } from "zod";
import { apiError, database, readBody, serverError } from "@/lib/api-response";
import { uuid } from "@/lib/schemas";
import { currentTeacher } from "@/lib/teacher-session";

const Body = z.object({ reason: z.string().trim().min(1, "Add a reason.").max(500, "Reason must be 500 characters or fewer.") });

/** POST /api/ask/questions/[id]/hide  { reason }: a teacher hides an unsuitable question. */
export async function POST(request: Request, ctx: RouteContext<"/api/ask/questions/[id]/hide">) {
  const { id } = await ctx.params;
  if (!uuid.safeParse(id).success) return apiError(404, "not_found", "This question was not found.");
  const db = database();
  if (db instanceof Response) return db;
  const teacher = await currentTeacher(db);
  if (!teacher) return apiError(401, "signed_out", "Please sign in again.");
  const body = await readBody(request, Body);
  if (body instanceof Response) return body;

  const { data, error } = await db
    .from("questions")
    .update({ status: "hidden" })
    .eq("id", id)
    .eq("status", "open")
    .select("id")
    .maybeSingle();
  if (error) return serverError("hide question", error);
  if (!data) return apiError(404, "not_open", "This question is no longer open.");
  await db.from("reports").insert({ target_type: "question", target_id: id, reason: `Hidden by teacher: ${body.reason}` });
  return new Response(null, { status: 204 });
}
