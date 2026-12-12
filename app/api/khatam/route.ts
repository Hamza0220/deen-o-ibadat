import { z } from "zod";
import { database, limitVisitor, readBody, serverError } from "@/lib/api-response";
import { CIRCLE_COLUMNS } from "@/lib/khatam-server";
import { firstName } from "@/lib/schemas";
import { hashToken, newToken } from "@/lib/security";

/**
 * Family khatam circles. Same pattern as the iftar events and the I'tikaf board: reads are public through these
 * routes, writes use the service role after our own checks, and the starter gets a key once (only its hash is
 * stored) to manage the circle.
 */

const CircleInput = z.object({
  title: z.string().trim().min(3, "The name must be 3 to 60 characters.").max(60, "The name must be 3 to 60 characters."),
  first_name: firstName,
  adult: z.literal(true, { error: "Only adults can start a khatam." }),
});

/** POST /api/khatam: starts a circle and returns its key once. 5 per hour per visitor. */
export async function POST(request: Request) {
  const db = database();
  if (db instanceof Response) return db;
  const limited = await limitVisitor(request, "khatam-circle", 5, 60 * 60);
  if (limited) return limited;
  const input = await readBody(request, CircleInput);
  if (input instanceof Response) return input;

  const { adult, ...row } = input;
  void adult;
  const { data: circle, error } = await db.from("khatam_circles").insert(row).select(CIRCLE_COLUMNS).single();
  if (error || !circle) return serverError("create khatam", error);

  const token = newToken();
  const { error: secretError } = await db
    .from("khatam_secrets")
    .insert({ circle_id: circle.id, admin_token_hash: hashToken(token) });
  if (secretError) {
    await db.from("khatam_circles").delete().eq("id", circle.id);
    return serverError("save khatam secret", secretError);
  }
  return Response.json({ circle, token }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
