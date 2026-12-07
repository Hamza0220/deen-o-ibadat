import { sampleAnswers, sampleQuestions, sampleReports, sampleTeachers } from "./sample-data";
import type { QafSource } from "@/components/sources/QafPassageCard";
import { DEMO_TEACHER_ID, MAX_ANSWER_SOURCES } from "./types";
import type {
  Answer,
  AnsweredQuestion,
  AskInput,
  Question,
  Report,
  ReportTarget,
  Teacher,
  TeacherAnswer,
  TeacherPreviewStatus,
} from "./types";

const STORAGE_KEY = "dio:ask:local-demo:v1";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const FIRST_NAME_PATTERN = /^\p{L}+(?:[-'’]\p{L}+)*$/u;
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

type AskStore = {
  teachers: Teacher[];
  questions: Question[];
  answers: Answer[];
  reports: Report[];
  teacherPreviewLoggedIn: boolean;
  failedAttempts: number;
  lockedUntil: number | null;
};

function freshStore(): AskStore {
  return {
    teachers: structuredClone(sampleTeachers),
    questions: structuredClone(sampleQuestions),
    answers: structuredClone(sampleAnswers),
    reports: structuredClone(sampleReports),
    teacherPreviewLoggedIn: false,
    failedAttempts: 0,
    lockedUntil: null,
  };
}

function readStore(): AskStore {
  if (typeof window === "undefined") throw new Error("Ask demo data is available in your browser only.");
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    throw new Error("Your browser could not read the local Ask demo. Check storage permissions and try again.");
  }
  if (!raw) return freshStore();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") throw new Error("invalid");
    const candidate = parsed as Partial<AskStore>;
    if (!Array.isArray(candidate.teachers) || !Array.isArray(candidate.questions)
      || !Array.isArray(candidate.answers) || !Array.isArray(candidate.reports)
      || typeof candidate.teacherPreviewLoggedIn !== "boolean"
      || !Number.isInteger(candidate.failedAttempts)
      || !(candidate.lockedUntil === null || typeof candidate.lockedUntil === "number")) {
      throw new Error("invalid");
    }
    return candidate as AskStore;
  } catch {
    throw new Error("Your local Ask demo data could not be read. Clear this site's storage and try again.");
  }
}

function writeStore(store: AskStore): void {
  if (typeof window === "undefined") throw new Error("Ask demo data is available in your browser only.");
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    window.dispatchEvent(new CustomEvent("ask-demo-updated"));
  } catch {
    throw new Error("Your browser could not save this Ask demo data. Check available storage and try again.");
  }
}

function newId(): string {
  if (typeof crypto === "undefined" || typeof crypto.randomUUID !== "function") {
    throw new Error("This browser cannot create a valid demo identifier. Try a modern browser.");
  }
  return crypto.randomUUID();
}

function assertUuid(value: string, label: string): void {
  if (typeof value !== "string" || !UUID_PATTERN.test(value)) throw new Error(`${label} must be a valid identifier.`);
}

function normalizeAskInput(input: AskInput): AskInput {
  if (!input || typeof input !== "object") throw new Error("Enter your question to continue.");
  const body = typeof input.body === "string" ? input.body.trim() : "";
  if (body.length < 10 || body.length > 500) throw new Error("Question must be between 10 and 500 characters.");
  const rawName = input.first_name;
  if (rawName !== null && rawName !== undefined && typeof rawName !== "string") throw new Error("First name must be text.");
  const firstName = typeof rawName === "string" ? rawName.trim() : null;
  if (firstName && firstName.length > 40) throw new Error("First name must be 40 characters or fewer.");
  if (firstName && !FIRST_NAME_PATTERN.test(firstName)) {
    throw new Error("Use one first name only. Letters, a hyphen, or an apostrophe are allowed; no spaces or contact details.");
  }
  const night = input.night;
  if (night !== null && night !== undefined && (!Number.isInteger(night) || night < 1 || night > 30)) {
    throw new Error("Night must be a whole number from 1 to 30.");
  }
  return { body, first_name: firstName || null, night: night ?? null };
}

function teacherFor(store: AskStore, id: string): Teacher {
  const teacher = store.teachers.find((item) => item.id === id && item.vetted);
  if (!teacher) throw new Error("A vetted preview teacher is not available.");
  return teacher;
}

function assertReason(reason: string): string {
  const normalized = typeof reason === "string" ? reason.trim() : "";
  if (normalized.length < 1 || normalized.length > 500) throw new Error("Reason must be between 1 and 500 characters.");
  return normalized;
}

export function subscribeToAskUpdates(onUpdate: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener("storage", onUpdate);
  window.addEventListener("ask-demo-updated", onUpdate);
  return () => {
    window.removeEventListener("storage", onUpdate);
    window.removeEventListener("ask-demo-updated", onUpdate);
  };
}

export async function listAnsweredQuestions(): Promise<AnsweredQuestion[]> {
  const store = readStore();
  return store.questions
    .filter((question) => question.status === "answered")
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((question) => ({
      ...question,
      answers: store.answers
        .filter((answer) => answer.question_id === question.id)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((answer) => ({ ...answer, teacher: teacherFor(store, answer.teacher_id) })),
    }))
    .filter((question) => question.answers.length > 0)
    .sort((a, b) => b.answers[0].created_at.localeCompare(a.answers[0].created_at));
}

export async function createQuestion(input: AskInput): Promise<Question> {
  const value = normalizeAskInput(input);
  const store = readStore();
  const question: Question = {
    id: newId(),
    night: value.night,
    first_name: value.first_name,
    body: value.body,
    status: "open",
    created_at: new Date().toISOString(),
  };
  store.questions = [question, ...store.questions];
  writeStore(store);
  return question;
}

export async function listOpenQuestions(): Promise<Question[]> {
  return readStore().questions
    .filter((question) => question.status === "open")
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export async function getTeacherPreviewStatus(): Promise<TeacherPreviewStatus> {
  const store = readStore();
  if (store.lockedUntil !== null && store.lockedUntil <= Date.now()) {
    store.lockedUntil = null;
    store.failedAttempts = 0;
    writeStore(store);
  }
  return {
    loggedIn: store.teacherPreviewLoggedIn,
    failedAttempts: store.failedAttempts,
    lockedUntil: store.lockedUntil,
  };
}

export async function loginTeacherPreview(passcode: string): Promise<TeacherPreviewStatus> {
  if (typeof passcode !== "string" || passcode.trim().length === 0) {
    throw new Error("Enter any text to preview the teacher dashboard.");
  }
  const store = readStore();
  if (store.lockedUntil && store.lockedUntil > Date.now()) throw new Error("That passcode is not right.");
  store.teacherPreviewLoggedIn = true;
  store.failedAttempts = 0;
  store.lockedUntil = null;
  writeStore(store);
  return { loggedIn: true, failedAttempts: 0, lockedUntil: null };
}

export async function simulateWrongPasscodePreview(): Promise<TeacherPreviewStatus> {
  const store = readStore();
  if (store.lockedUntil && store.lockedUntil > Date.now()) {
    throw new Error("That passcode is not right.");
  }
  if (store.lockedUntil !== null && store.lockedUntil <= Date.now()) {
    store.lockedUntil = null;
    store.failedAttempts = 0;
  }
  store.teacherPreviewLoggedIn = false;
  store.failedAttempts += 1;
  if (store.failedAttempts >= MAX_ATTEMPTS) {
    store.lockedUntil = Date.now() + LOCKOUT_MS;
    store.failedAttempts = MAX_ATTEMPTS;
  }
  writeStore(store);
  return { loggedIn: false, failedAttempts: store.failedAttempts, lockedUntil: store.lockedUntil };
}

export async function logoutTeacherPreview(): Promise<void> {
  const store = readStore();
  store.teacherPreviewLoggedIn = false;
  writeStore(store);
}

export async function answerQuestion(questionId: string, body: string, sources: QafSource[] = []): Promise<Answer> {
  assertUuid(questionId, "Question identifier");
  const answerBody = typeof body === "string" ? body.trim() : "";
  if (answerBody.length < 2 || answerBody.length > 2000) throw new Error("Answer must be between 2 and 2,000 characters.");
  if (!Array.isArray(sources) || sources.length > MAX_ANSWER_SOURCES) {
    throw new Error(`Attach up to ${MAX_ANSWER_SOURCES} sources.`);
  }
  const store = readStore();
  if (!store.teacherPreviewLoggedIn) throw new Error("Preview teacher access is not active.");
  const question = store.questions.find((item) => item.id === questionId);
  if (!question || question.status !== "open") throw new Error("This question is no longer open.");
  const teacher = teacherFor(store, DEMO_TEACHER_ID);
  const answer: Answer = {
    id: newId(),
    question_id: question.id,
    teacher_id: teacher.id,
    body: answerBody,
    sources,
    created_at: new Date().toISOString(),
  };
  store.answers = [answer, ...store.answers];
  store.questions = store.questions.map((item) => item.id === questionId ? { ...item, status: "answered" } : item);
  writeStore(store);
  return answer;
}

export async function listMyAnswers(): Promise<TeacherAnswer[]> {
  const store = readStore();
  if (!store.teacherPreviewLoggedIn) throw new Error("Preview teacher access is not active.");
  const teacher = teacherFor(store, DEMO_TEACHER_ID);
  return store.answers
    .filter((answer) => answer.teacher_id === teacher.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .flatMap((answer) => {
      const question = store.questions.find((item) => item.id === answer.question_id);
      return question ? [{ ...answer, question, teacher }] : [];
    });
}

export async function hideQuestion(questionId: string, reason: string): Promise<void> {
  assertUuid(questionId, "Question identifier");
  const normalizedReason = assertReason(reason);
  const store = readStore();
  if (!store.teacherPreviewLoggedIn) throw new Error("Preview teacher access is not active.");
  const question = store.questions.find((item) => item.id === questionId);
  if (!question || question.status !== "open") throw new Error("This question is no longer open.");
  const report: Report = {
    id: newId(),
    target_type: "question",
    target_id: questionId,
    reason: normalizedReason,
    created_at: new Date().toISOString(),
  };
  store.questions = store.questions.map((item) => item.id === questionId ? { ...item, status: "hidden" } : item);
  store.reports = [report, ...store.reports];
  writeStore(store);
}

export async function createReport(targetType: ReportTarget, targetId: string, reason: string): Promise<Report> {
  assertUuid(targetId, "Report target identifier");
  if (targetType !== "question" && targetType !== "answer") throw new Error("Choose a valid report target.");
  const normalizedReason = assertReason(reason);
  const store = readStore();
  const exists = targetType === "question"
    ? store.questions.some((question) => question.id === targetId)
    : store.answers.some((answer) => answer.id === targetId);
  if (!exists) throw new Error("This item could not be found.");
  const report: Report = {
    id: newId(),
    target_type: targetType,
    target_id: targetId,
    reason: normalizedReason,
    created_at: new Date().toISOString(),
  };
  store.reports = [report, ...store.reports];
  writeStore(store);
  return report;
}
