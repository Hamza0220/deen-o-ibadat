import { z } from "zod";
import { apiError, database, limitVisitor, readBody } from "@/lib/api-response";
import { isEventAdmin } from "@/lib/iftar-admin";
import { uuid } from "@/lib/schemas";

const Body = z.object({ token: z.string().min(1).max(100) });

/** POST /api/iftar/events/[id]/admin  { token }: checks an admin link before showing the admin page. */
export async function POST(request: Request, ctx: RouteContext<"/api/iftar/events/[id]/admin">) {
  const { id } = await ctx.params;
  if (!uuid.safeParse(id).success) return apiError(404, "not_found", "We couldn't find this iftar. Check the link.");
  const db = database();
  if (db instanceof Response) return db;
  const limited = await limitVisitor(request, "iftar-admin-check", 30, 15 * 60);
  if (limited) return limited;
  const body = await readBody(request, Body);
  if (body instanceof Response) return body;
  if (!(await isEventAdmin(db, id, body.token))) return apiError(403, "forbidden", "This admin link is not valid.");
  return Response.json({ ok: true });
}
