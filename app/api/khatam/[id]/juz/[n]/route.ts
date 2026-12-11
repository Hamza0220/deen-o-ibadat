import { z } from "zod";
import { apiError, database, readBody, serverError } from "@/lib/api-response";
import { JUZ_COLUMNS, isReader, isStarter, openCircle } from "@/lib/khatam-server";
import { uuid } from "@/lib/schemas";

const Body = z.object({
  token: z.string().min(20).max(100),
  action: z.enum(["read", "unread", "release"]),
});

/**
 * PATCH /api/khatam/[id]/juz/[n]: whoever took the juz (with their key), or the starter, marks it read, takes the
 * mark back, or gives the juz back so someone else can take it.
 */
export async function PATCH(request: Request, ctx: RouteContext<"/api/khatam/[id]/juz/[n]">) {
  const { id, n } = await ctx.params;
  const juz = Number(n);
  if (!uuid.safeParse(id).success || !Number.isInteger(juz) || juz < 1 || juz > 30) {
    return apiError(404, "not_found", "We couldn't find this juz. Check the link.");
  }
  const db = database();
  if (db instanceof Response) return db;
  const body = await readBody(request, Body);
  if (body instanceof Response) return body;

  const { data: circle, error: circleError } = await openCircle(db, id);
  if (circleError) return serverError("read khatam", circleError);
  if (!circle) return apiError(404, "not_found", "We couldn't find this khatam. It may have been closed.");

  const allowed = (await isReader(db, id, juz, body.token)) || (await isStarter(db, id, body.token));
  if (!allowed) return apiError(403, "forbidden", "Only the person who took this juz, or the starter, can change it.");

  if (body.action === "release") {
    const { error } = await db.from("khatam_juz").delete().eq("circle_id", id).eq("juz", juz);
    if (error) return serverError("release khatam juz", error);
    return Response.json({ ok: true });
  }

  const read = body.action === "read";
  const { data, error } = await db
    .from("khatam_juz")
    .update({ status: read ? "read" : "taken", read_at: read ? new Date().toISOString() : null })
    .eq("circle_id", id)
    .eq("juz", juz)
    .select(JUZ_COLUMNS)
    .maybeSingle();
  if (error) return serverError("mark khatam juz", error);
  if (!data) return apiError(404, "not_found", "This juz is free now. Take it again to read it.");
  return Response.json({ juz: data });
}
