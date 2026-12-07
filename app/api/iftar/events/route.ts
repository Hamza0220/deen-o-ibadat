import { apiError, database, limitVisitor, readBody, serverError } from "@/lib/api-response";
import { earliestEventDate, EVENT_COLUMNS } from "@/lib/iftar-admin";
import { EventInput } from "@/lib/schemas";
import { hashToken, newToken } from "@/lib/security";

/** GET /api/iftar/events: upcoming open iftars (newest first, at most 12). */
export async function GET() {
  const db = database();
  if (db instanceof Response) return db;
  const { data, error } = await db
    .from("iftar_events")
    .select(EVENT_COLUMNS)
    .eq("status", "open")
    .gte("event_date", earliestEventDate())
    .order("event_date", { ascending: true })
    .limit(12);
  if (error) return serverError("list events", error);
  return Response.json({ events: data });
}

/**
 * POST /api/iftar/events: creates an iftar. Returns the admin token ONCE; only
 * its hash is stored. 5 events per hour per visitor.
 */
export async function POST(request: Request) {
  const db = database();
  if (db instanceof Response) return db;
  const limited = await limitVisitor(request, "iftar-event", 5, 60 * 60);
  if (limited) return limited;
  const input = await readBody(request, EventInput);
  if (input instanceof Response) return input;
  if (input.event_date < earliestEventDate()) return apiError(400, "invalid_input", "Choose today or a later date.");

  const { data: event, error } = await db.from("iftar_events").insert(input).select(EVENT_COLUMNS).single();
  if (error || !event) return serverError("create event", error);

  const adminToken = newToken();
  const { error: secretError } = await db
    .from("iftar_event_secrets")
    .insert({ event_id: event.id, admin_token_hash: hashToken(adminToken) });
  if (secretError) {
    await db.from("iftar_events").delete().eq("id", event.id);
    return serverError("save event secret", secretError);
  }
  return Response.json({ event, adminToken }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
