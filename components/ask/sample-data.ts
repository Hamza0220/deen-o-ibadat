// TEMPORARY sample data - will be replaced by API calls (docs/technical-spec.md Section 4.2)
import type { Answer, Question, Report, Teacher } from "./types";

export const sampleTeachers: Teacher[] = [
  {
    id: "09b5c431-0d4a-4b78-9cc6-762f904e15f7",
    display_name: "Community teacher",
    teacher_type: "qari",
    vetted: true,
    created_at: "2026-12-01T09:00:00.000Z",
  },
];

export const sampleQuestions: Question[] = [
  {
    id: "1acb83cd-b51a-4ac2-bd40-b0f29f2a1101",
    night: null,
    first_name: null,
    body: "Where can I find the community gathering times for this week?",
    status: "open",
    created_at: "2026-12-04T09:20:00.000Z",
  },
  {
    id: "2bdc94de-c62b-4bd3-8e51-c1030a3b2202",
    night: 4,
    first_name: "Mina",
    body: "Is the side entrance open for families during the evening programme?",
    status: "open",
    created_at: "2026-12-04T10:05:00.000Z",
  },
  {
    id: "3ceda5ef-d73c-4ce4-9f62-d2141b4c3303",
    night: null,
    first_name: null,
    body: "Is there a quiet room available near the community hall?",
    status: "open",
    created_at: "2026-12-04T10:40:00.000Z",
  },
];

export const sampleAnswers: Answer[] = [];
export const sampleReports: Report[] = [];
