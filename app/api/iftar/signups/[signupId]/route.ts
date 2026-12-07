import { z } from "zod";
import { apiError, database, readBody, serverError } from "@/lib/api-response";
import { isEventAdmin } from "@/lib/iftar-admin";
import { uuid } from "@/lib/schemas";

const Body = z.object({ token: z.string().min(20).max(100) });

/** DELETE /api/iftar/signups/[signupId]  { token }: the event admin removes a sign-up. */
export async function DELETE(request: Request, ctx: RouteContext<"/api/iftar/signups/[signupId]">) {
  const { signupId } = await ctx.params;
  if (!uuid.safeParse(signupId).success) return apiError(404, "not_found", "This sign-up was not found.");
  const db = database();
  if (db instanceof Response) return db;
  const body = await readBody(request, Body);
  if (body instanceof Response) return body;

  const { data: signup, error } = await db.from("iftar_signups").select("event_id").eq("id", signupId).maybeSingle();
  if (error) return serverError("find signup", error);
  if (!signup) return apiError(404, "not_found", "This sign-up was not found.");
  if (!(await isEventAdmin(db, signup.event_id as string, body.token))) {
    return apiError(403, "forbidden", "This admin link is not valid.");
  }
  const { error: deleteError } = await db.from("iftar_signups").delete().eq("id", signupId);
  if (deleteError) return serverError("delete signup", deleteError);
  return new Response(null, { status: 204 });
}
