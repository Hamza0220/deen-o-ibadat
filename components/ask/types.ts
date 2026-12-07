import type { QafSource } from "@/components/sources/QafPassageCard";

export type TeacherType = "qari" | "hafiz" | "alim";
export type QuestionStatus = "open" | "answered" | "hidden";
export type ReportTarget = "question" | "answer";

export type Teacher = {
  id: string;
  display_name: string;
  teacher_type: TeacherType;
  vetted: boolean;
  created_at: string;
};

export type Question = {
  id: string;
  night: number | null;
  first_name: string | null;
  body: string;
  status: QuestionStatus;
  created_at: string;
};

export type Answer = {
  id: string;
  question_id: string;
  teacher_id: string;
  body: string;
  /** Classical passages the teacher attached (Qaf), shown unaltered. */
  sources?: QafSource[];
  created_at: string;
};

/** Most passages a teacher can attach to one answer. */
export const MAX_ANSWER_SOURCES = 3;

export type Report = {
  id: string;
  target_type: "iftar_event" | "question" | "answer" | "ayah";
  target_id: string;
  reason: string;
  created_at: string;
};

export type AskInput = Pick<Question, "body" | "first_name" | "night">;
export type AnsweredQuestion = Question & {
  answers: (Answer & { teacher: Teacher })[];
};
export type TeacherAnswer = Answer & { question: Question; teacher: Teacher };
export type TeacherPreviewStatus = {
  loggedIn: boolean;
  failedAttempts: number;
  lockedUntil: number | null;
};

export const DEMO_TEACHER_ID = "09b5c431-0d4a-4b78-9cc6-762f904e15f7";
