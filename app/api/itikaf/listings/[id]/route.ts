import { z } from "zod";
import { apiError, database, readBody, serverError } from "@/lib/api-response";
import { uuid } from "@/lib/schemas";
import { tokenMatches } from "@/lib/security";

const Body = z.object({ token: z.string().min(20).max(100) });

/** DELETE /api/itikaf/listings/[id]: the person who posted it takes it down, with the token they were given. */
export async function DELETE(request: Request, ctx: RouteContext<"/api/itikaf/listings/[id]">) {
  const { id } = await ctx.params;
  if (!uuid.safeParse(id).success) return apiError(404, "not_found", "We couldn't find this listing.");
  const db = database();
  if (db instanceof Response) return db;
  const body = await readBody(request, Body);
  if (body instanceof Response) return body;

  const { data, error } = await db.from("itikaf_secrets").select("admin_token_hash").eq("listing_id", id).maybeSingle();
  if (error) return serverError("read itikaf secret", error);
  if (!data || !tokenMatches(body.token, data.admin_token_hash as string)) {
    return apiError(403, "forbidden", "This listing could not be taken down with that key.");
  }
  const { error: deleteError } = await db.from("itikaf_listings").delete().eq("id", id);
  if (deleteError) return serverError("delete itikaf listing", deleteError);
  return Response.json({ ok: true });
}
