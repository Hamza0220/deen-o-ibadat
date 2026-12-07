import { z } from "zod";
import { apiError, database, limitVisitor, readBody, serverError } from "@/lib/api-response";
import { verifyPasscode } from "@/lib/security";
import { startTeacherSession } from "@/lib/teacher-session";

const Body = z.object({ passcode: z.string().min(1, "Enter your passcode.").max(200) });

/**
 * POST /api/ask/teacher/login  { passcode }
 * 5 attempts per 15 minutes per visitor (docs/technical-spec.md §10). The same
 * message is used for every failure, so it never reveals which part was wrong.
 */
export async function POST(request: Request) {
  const db = database();
  if (db instanceof Response) return db;
  const limited = await limitVisitor(request, "teacher-login", 5, 15 * 60);
  if (limited) return apiError(429, "locked", "Too many attempts. Please try again in 15 minutes.", limited.headers);
  const body = await readBody(request, Body);
  if (body instanceof Response) return body;

  const { data, error } = await db.from("teacher_secrets").select("teacher_id, passcode_hash, teachers!inner(vetted)");
  if (error) return serverError("teacher login", error);

  for (const row of data ?? []) {
    const vetted = (row.teachers as unknown as { vetted: boolean })?.vetted;
    if (vetted && (await verifyPasscode(body.passcode, row.passcode_hash as string))) {
      try {
        await startTeacherSession(db, row.teacher_id as string);
      } catch (sessionError) {
        return serverError("start session", sessionError);
      }
      return Response.json({ ok: true });
    }
  }
  return apiError(401, "wrong_passcode", "That passcode is not right.");
}
