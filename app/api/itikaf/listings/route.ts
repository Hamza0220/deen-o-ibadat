import { z } from "zod";
import { apiError, database, limitVisitor, readBody, serverError } from "@/lib/api-response";
import { earliestEventDate } from "@/lib/iftar-admin";
import { firstName } from "@/lib/schemas";
import { hashToken, newToken } from "@/lib/security";

/**
 * I'tikaf board. Same pattern as the iftar events: reads are public, writes go through here with the service
 * role, and the person who posts gets a token once (only its hash is stored) to take their listing down.
 */

const COLUMNS = "id, kind, mosque, area, first_name, start_date, end_date, note, created_at";
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const validDate = (v: string) => {
  const date = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === v;
};

const ListingInput = z
  .object({
    kind: z.enum(["mosque", "sitting"]),
    mosque: z.string().trim().min(3, "Mosque name must be 3 to 80 characters.").max(80, "Mosque name must be 3 to 80 characters."),
    area: z.string().trim().min(2, "Area must be 2 to 80 characters.").max(80, "Area must be 2 to 80 characters."),
    first_name: firstName,
    start_date: z.string().regex(ISO_DATE, "Choose a valid date.").refine(validDate, "Choose a valid calendar date."),
    end_date: z.string().regex(ISO_DATE, "Choose a valid date.").refine(validDate, "Choose a valid calendar date."),
    note: z
      .string()
      .trim()
      .max(120, "The note must be 120 characters or fewer.")
      .transform((v) => v || null)
      .nullish()
      .transform((v) => v ?? null),
    adult: z.literal(true, { error: "Only adults can post here." }),
  })
  .refine((v) => v.end_date >= v.start_date, "The last day cannot be before the first day.")
  .refine(
    (v) => (Date.parse(v.end_date) - Date.parse(v.start_date)) / 86_400_000 <= 40,
    "I'tikaf cannot be listed for more than 40 days.",
  );

/** GET /api/itikaf/listings?area=text: open listings that have not ended, nearest first (at most 60). */
export async function GET(request: Request) {
  const db = database();
  if (db instanceof Response) return db;
  const area = new URL(request.url).searchParams.get("area")?.trim().slice(0, 80) ?? "";
  let query = db
    .from("itikaf_listings")
    .select(COLUMNS)
    .eq("status", "open")
    .gte("end_date", earliestEventDate())
    .order("start_date", { ascending: true })
    .limit(60);
  // Plain contains-match on the area or the mosque; the characters that mean something to the filter are removed.
  const safe = area.replace(/[%_,()*\\]/g, " ").trim();
  if (safe) query = query.or(`area.ilike.%${safe}%,mosque.ilike.%${safe}%`);
  const { data, error } = await query;
  if (error) return serverError("list itikaf", error);
  return Response.json({ listings: data }, { headers: { "Cache-Control": "no-store" } });
}

/** POST /api/itikaf/listings: adds a listing and returns its token once. 5 per hour per visitor. */
export async function POST(request: Request) {
  const db = database();
  if (db instanceof Response) return db;
  const limited = await limitVisitor(request, "itikaf-listing", 5, 60 * 60);
  if (limited) return limited;
  const input = await readBody(request, ListingInput);
  if (input instanceof Response) return input;
  if (input.end_date < earliestEventDate()) return apiError(400, "invalid_input", "Choose dates from today onwards.");

  const { adult, ...row } = input;
  void adult;
  const { data: listing, error } = await db.from("itikaf_listings").insert(row).select(COLUMNS).single();
  if (error || !listing) return serverError("create itikaf listing", error);

  const token = newToken();
  const { error: secretError } = await db
    .from("itikaf_secrets")
    .insert({ listing_id: listing.id, admin_token_hash: hashToken(token) });
  if (secretError) {
    await db.from("itikaf_listings").delete().eq("id", listing.id);
    return serverError("save itikaf secret", secretError);
  }
  return Response.json({ listing, token }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
