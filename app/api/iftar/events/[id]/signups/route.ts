import { apiError, database, limitVisitor, readBody, serverError } from "@/lib/api-response";
import { SIGNUP_COLUMNS } from "@/lib/iftar-admin";
import { SignupInput, uuid } from "@/lib/schemas";

/** POST /api/iftar/events/[id]/signups: a neighbour adds a contribution. 20 per 10 minutes per visitor. */
export async function POST(request: Request, ctx: RouteContext<"/api/iftar/events/[id]/signups">) {
  const { id } = await ctx.params;
  if (!uuid.safeParse(id).success) return apiError(404, "not_found", "We couldn't find this iftar. Check the link.");
  const db = database();
  if (db instanceof Response) return db;
  const limited = await limitVisitor(request, "iftar-signup", 20, 10 * 60);
  if (limited) return limited;
  const input = await readBody(request, SignupInput);
  if (input instanceof Response) return input;

  const { data: event, error: eventError } = await db.from("iftar_events").select("status").eq("id", id).maybeSingle();
  if (eventError) return serverError("check event", eventError);
  if (!event) return apiError(404, "not_found", "We couldn't find this iftar. Check the link.");
  if (event.status !== "open") {
    return apiError(409, "closed", "This iftar is closed. JazakAllahu khair to everyone who helped.");
  }

  const { data, error } = await db
    .from("iftar_signups")
    .insert({ ...input, event_id: id })
    .select(SIGNUP_COLUMNS)
    .single();
  if (error) return serverError("create signup", error);
  return Response.json({ signup: data }, { status: 201 });
}
