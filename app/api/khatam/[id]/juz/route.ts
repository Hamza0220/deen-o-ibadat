import { z } from "zod";
import { apiError, database, limitVisitor, readBody, serverError } from "@/lib/api-response";
import { JUZ_COLUMNS, openCircle } from "@/lib/khatam-server";
import { firstName, uuid } from "@/lib/schemas";
import { hashToken, newToken } from "@/lib/security";

const TakeInput = z.object({
  juz: z.number().int().min(1).max(30),
  first_name: firstName.refine((v) => !!v, "Please type your first name."),
  adult: z.literal(true, { error: "Only adults can take a juz here." }),
});

/**
 * POST /api/khatam/[id]/juz: someone with the link takes a juz. Returns a key once, for marking it read or giving
 * it back. The juz is taken atomically: if someone took it a moment earlier, this answers 409. 30 per 10 minutes.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/khatam/[id]/juz">) {
  const { id } = await ctx.params;
  if (!uuid.safeParse(id).success) return apiError(404, "not_found", "We couldn't find this khatam. Check the link.");
  const db = database();
  if (db instanceof Response) return db;
  const limited = await limitVisitor(request, "khatam-juz", 30, 10 * 60);
  if (limited) return limited;
  const input = await readBody(request, TakeInput);
  if (input instanceof Response) return input;

  const { data: circle, error: circleError } = await openCircle(db, id);
  if (circleError) return serverError("read khatam", circleError);
  if (!circle) return apiError(404, "not_found", "We couldn't find this khatam. It may have been closed.");

  const { data: row, error } = await db
    .from("khatam_juz")
    .insert({ circle_id: id, juz: input.juz, first_name: input.first_name })
    .select(JUZ_COLUMNS)
    .single();
  if (error?.code === "23505") return apiError(409, "taken", `Someone has just taken juz ${input.juz}. Please choose another.`);
  if (error || !row) return serverError("take khatam juz", error);

  const token = newToken();
  const { error: secretError } = await db
    .from("khatam_juz_secrets")
    .insert({ circle_id: id, juz: input.juz, token_hash: hashToken(token) });
  if (secretError) {
    await db.from("khatam_juz").delete().eq("circle_id", id).eq("juz", input.juz);
    return serverError("save khatam juz secret", secretError);
  }
  return Response.json({ juz: row, token }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
