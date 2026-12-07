import { database, limitVisitor, readBody, serverError } from "@/lib/api-response";
import { ReportInput } from "@/lib/schemas";

/** POST /api/report: anyone can report an event, question, answer or ayah. 10 per hour per visitor. */
export async function POST(request: Request) {
  const db = database();
  if (db instanceof Response) return db;
  const limited = await limitVisitor(request, "report", 10, 60 * 60);
  if (limited) return limited;
  const input = await readBody(request, ReportInput);
  if (input instanceof Response) return input;
  const { error } = await db.from("reports").insert(input);
  if (error) return serverError("create report", error);
  return Response.json({ ok: true }, { status: 201 });
}
