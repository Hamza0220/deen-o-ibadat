import { z } from "zod";
import { apiError, database, readBody, serverError } from "@/lib/api-response";
import { earliestEventDate, EVENT_COLUMNS, isEventAdmin, SIGNUP_COLUMNS } from "@/lib/iftar-admin";
import { EventInput, uuid } from "@/lib/schemas";

/** GET /api/iftar/events/[id]: the event and its sign-ups. */
export async function GET(_request: Request, ctx: RouteContext<"/api/iftar/events/[id]">) {
  const { id } = await ctx.params;
  if (!uuid.safeParse(id).success) return apiError(404, "not_found", "We couldn't find this iftar. Check the link.");
  const db = database();
  if (db instanceof Response) return db;
  const [event, signups] = await Promise.all([
    db.from("iftar_events").select(EVENT_COLUMNS).eq("id", id).maybeSingle(),
    db.from("iftar_signups").select(SIGNUP_COLUMNS).eq("event_id", id).order("created_at", { ascending: false }),
  ]);
  if (event.error || signups.error) return serverError("get event", event.error ?? signups.error);
  if (!event.data) return apiError(404, "not_found", "We couldn't find this iftar. Check the link.");
  return Response.json({ event: event.data, signups: signups.data }, { headers: { "Cache-Control": "no-store" } });
}

const Patch = EventInput.partial().extend({
  token: z.string().min(20).max(100),
  status: z.enum(["open", "closed"]).optional(),
});

/** PATCH /api/iftar/events/[id]: edit or open/close an event (admin token required). */
export async function PATCH(request: Request, ctx: RouteContext<"/api/iftar/events/[id]">) {
  const { id } = await ctx.params;
  if (!uuid.safeParse(id).success) return apiError(404, "not_found", "We couldn't find this iftar. Check the link.");
  const db = database();
  if (db instanceof Response) return db;
  const body = await readBody(request, Patch);
  if (body instanceof Response) return body;
  const { token, ...changes } = body;
  if (!(await isEventAdmin(db, id, token))) return apiError(403, "forbidden", "This admin link is not valid.");
  if (changes.event_date && changes.event_date < earliestEventDate()) {
    return apiError(400, "invalid_input", "Choose today or a later date.");
  }
  if (Object.keys(changes).length === 0) return apiError(400, "invalid_input", "Nothing to change.");

  const { data, error } = await db.from("iftar_events").update(changes).eq("id", id).select(EVENT_COLUMNS).maybeSingle();
  if (error) return serverError("update event", error);
  if (!data) return apiError(404, "not_found", "We couldn't find this iftar. Check the link.");
  return Response.json({ event: data });
}
