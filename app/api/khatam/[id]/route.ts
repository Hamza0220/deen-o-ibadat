import { z } from "zod";
import { apiError, database, readBody, serverError } from "@/lib/api-response";
import { JUZ_COUNT } from "@/lib/khatam";
import { JUZ_COLUMNS, isStarter, openCircle } from "@/lib/khatam-server";
import { uuid } from "@/lib/schemas";

const NOT_FOUND = "We couldn't find this khatam. Check the link, or it may have been closed.";

/** GET /api/khatam/[id]: the circle and who holds which juz. */
export async function GET(_request: Request, ctx: RouteContext<"/api/khatam/[id]">) {
  const { id } = await ctx.params;
  if (!uuid.safeParse(id).success) return apiError(404, "not_found", NOT_FOUND);
  const db = database();
  if (db instanceof Response) return db;

  const [{ data: circle, error }, { data: juz, error: juzError }] = await Promise.all([
    openCircle(db, id),
    db.from("khatam_juz").select(JUZ_COLUMNS).eq("circle_id", id).order("juz"),
  ]);
  if (error || juzError) return serverError("read khatam", error ?? juzError);
  if (!circle) return apiError(404, "not_found", NOT_FOUND);
  return Response.json({ circle, juz: juz ?? [] }, { headers: { "Cache-Control": "no-store" } });
}

const Body = z.object({
  token: z.string().min(20).max(100),
  action: z.enum(["new_round", "close"]),
});

/**
 * PATCH /api/khatam/[id]: the starter's actions, with their key.
 * - new_round: once all 30 juz are read, count the khatam and free every juz for the next one.
 * - close: delete the circle and everything in it.
 */
export async function PATCH(request: Request, ctx: RouteContext<"/api/khatam/[id]">) {
  const { id } = await ctx.params;
  if (!uuid.safeParse(id).success) return apiError(404, "not_found", NOT_FOUND);
  const db = database();
  if (db instanceof Response) return db;
  const body = await readBody(request, Body);
  if (body instanceof Response) return body;

  const { data: circle, error } = await openCircle(db, id);
  if (error) return serverError("read khatam", error);
  if (!circle) return apiError(404, "not_found", NOT_FOUND);
  if (!(await isStarter(db, id, body.token))) {
    return apiError(403, "forbidden", "Only the person who started this khatam can do that.");
  }

  if (body.action === "close") {
    const { error: deleteError } = await db.from("khatam_circles").delete().eq("id", id);
    if (deleteError) return serverError("close khatam", deleteError);
    return Response.json({ ok: true });
  }

  const { count, error: countError } = await db
    .from("khatam_juz")
    .select("juz", { count: "exact", head: true })
    .eq("circle_id", id)
    .eq("status", "read");
  if (countError) return serverError("count khatam", countError);
  if ((count ?? 0) < JUZ_COUNT) return apiError(409, "not_finished", "All 30 juz must be read before a new khatam.");

  const { error: clearError } = await db.from("khatam_juz").delete().eq("circle_id", id);
  if (clearError) return serverError("clear khatam", clearError);
  const { data: updated, error: updateError } = await db
    .from("khatam_circles")
    .update({ rounds_done: (circle.rounds_done as number) + 1 })
    .eq("id", id)
    .select("rounds_done")
    .single();
  if (updateError) return serverError("count khatam round", updateError);
  return Response.json({ rounds_done: updated.rounds_done });
}
