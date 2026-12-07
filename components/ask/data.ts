import type { QafSource } from "@/components/sources/QafPassageCard";
import { apiFetch, jsonBody } from "@/lib/api-client";
import { LIVE_BACKEND, subscribeToTables } from "@/lib/supabase/browser";
import * as local from "./local-data";
import type {
  Answer,
  AnsweredQuestion,
  AskInput,
  Question,
  Report,
  ReportTarget,
  TeacherAnswer,
  TeacherPreviewStatus,
} from "./types";

/**
 * Ask a Teacher data. With Supabase set up (LIVE_BACKEND) every call goes to
 * our API routes; otherwise the local demo in this browser is used, so the
 * pages work the same either way.
 */

export { LIVE_BACKEND };

export function subscribeToAskUpdates(onUpdate: () => void): () => void {
  if (!LIVE_BACKEND) return local.subscribeToAskUpdates(onUpdate);
  return subscribeToTables("ask", ["questions", "answers"], onUpdate, { pollSeconds: 15 });
}

export async function listAnsweredQuestions(): Promise<AnsweredQuestion[]> {
  if (!LIVE_BACKEND) return local.listAnsweredQuestions();
  return (await apiFetch<{ questions: AnsweredQuestion[] }>("/api/ask/questions")).questions;
}

export async function createQuestion(input: AskInput): Promise<Question> {
  if (!LIVE_BACKEND) return local.createQuestion(input);
  return (await apiFetch<{ question: Question }>("/api/ask/questions", { method: "POST", body: jsonBody(input) })).question;
}

export async function createReport(targetType: ReportTarget, targetId: string, reason: string): Promise<Report> {
  if (!LIVE_BACKEND) return local.createReport(targetType, targetId, reason);
  await apiFetch("/api/report", { method: "POST", body: jsonBody({ target_type: targetType, target_id: targetId, reason }) });
  return { id: "", target_type: targetType, target_id: targetId, reason, created_at: new Date().toISOString() };
}

// ---------- Teacher ----------

const SIGNED_OUT: TeacherPreviewStatus = { loggedIn: false, failedAttempts: 0, lockedUntil: null };

export async function getTeacherPreviewStatus(): Promise<TeacherPreviewStatus> {
  if (!LIVE_BACKEND) return local.getTeacherPreviewStatus();
  const { teacher } = await apiFetch<{ teacher: unknown }>("/api/ask/teacher/me");
  return teacher ? { ...SIGNED_OUT, loggedIn: true } : SIGNED_OUT;
}

export async function loginTeacherPreview(passcode: string): Promise<TeacherPreviewStatus> {
  if (!LIVE_BACKEND) return local.loginTeacherPreview(passcode);
  await apiFetch("/api/ask/teacher/login", { method: "POST", body: jsonBody({ passcode }) });
  return { ...SIGNED_OUT, loggedIn: true };
}

/** Demo only: shows the wrong-passcode and lockout states without a server. */
export async function simulateWrongPasscodePreview(): Promise<TeacherPreviewStatus> {
  return local.simulateWrongPasscodePreview();
}

export async function logoutTeacherPreview(): Promise<void> {
  if (!LIVE_BACKEND) return local.logoutTeacherPreview();
  await apiFetch("/api/ask/teacher/logout", { method: "POST" });
}

type TeacherData = { questions: Question[]; answers: TeacherAnswer[] };

/** One request serves both lists; a short-lived promise avoids fetching twice. */
let pending: Promise<TeacherData> | null = null;
function teacherData(): Promise<TeacherData> {
  pending ??= apiFetch<TeacherData>("/api/ask/teacher/questions").finally(() => {
    window.setTimeout(() => (pending = null), 500);
  });
  return pending;
}

export async function listOpenQuestions(): Promise<Question[]> {
  if (!LIVE_BACKEND) return local.listOpenQuestions();
  return (await teacherData()).questions;
}

export async function listMyAnswers(): Promise<TeacherAnswer[]> {
  if (!LIVE_BACKEND) return local.listMyAnswers();
  return (await teacherData()).answers;
}

export async function answerQuestion(questionId: string, body: string, sources: QafSource[] = []): Promise<Answer> {
  if (!LIVE_BACKEND) return local.answerQuestion(questionId, body, sources);
  const result = await apiFetch<{ answer: Answer }>("/api/ask/answers", {
    method: "POST",
    body: jsonBody({ questionId, body, sourceIds: sources.map((s) => s.id) }),
  });
  return result.answer;
}

export async function hideQuestion(questionId: string, reason: string): Promise<void> {
  if (!LIVE_BACKEND) return local.hideQuestion(questionId, reason);
  await apiFetch(`/api/ask/questions/${questionId}/hide`, { method: "POST", body: jsonBody({ reason }) });
}
