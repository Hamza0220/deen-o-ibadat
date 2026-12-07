import { z } from "zod";

/**
 * Input rules shared by the API and the forms. They match the database
 * checks in supabase/migrations/0001_init.sql.
 */

const FIRST_NAME = /^\p{L}+(?:[-'’]\p{L}+)*$/u;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const firstName = z
  .string()
  .trim()
  .max(40, "First name must be 40 characters or fewer.")
  .refine((v) => v === "" || FIRST_NAME.test(v), "Use one first name only, with no spaces or contact details.")
  .transform((v) => v || null)
  .nullish()
  .transform((v) => v ?? null);

export const uuid = z.string().uuid("That link is not valid.");

export const EventInput = z.object({
  title: z.string().trim().min(3, "Title must be between 3 and 80 characters.").max(80, "Title must be between 3 and 80 characters."),
  event_date: z
    .string()
    .regex(ISO_DATE, "Choose a valid date.")
    // Round-trip check: rejects dates like 2026-02-30 that JavaScript would roll over.
    .refine((v) => {
      const date = new Date(`${v}T00:00:00Z`);
      return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === v;
    }, "Choose a valid calendar date."),
  event_time: z.string().trim().min(1, "Enter a time.").max(40, "Time must be 40 characters or fewer."),
  area: z.string().trim().min(2, "Area must be between 2 and 80 characters.").max(80, "Area must be between 2 and 80 characters."),
  headcount: z.number().int().min(1, "Expected people must be from 1 to 500.").max(500, "Expected people must be from 1 to 500."),
});

export const SignupInput = z
  .object({
    first_name: firstName,
    category: z.enum(["main", "rice_bread", "dates_drinks", "dessert", "extra_plate"]),
    plates: z.number().int().min(1).max(20),
    note: z
      .string()
      .trim()
      .max(120, "Note must be 120 characters or fewer.")
      .nullish()
      .transform((v) => v || null),
  })
  .refine((v) => v.category === "extra_plate" || v.first_name, {
    message: "Add one first name for a contribution.",
    path: ["first_name"],
  });

export const QuestionInput = z.object({
  body: z.string().trim().min(10, "Question must be between 10 and 500 characters.").max(500, "Question must be between 10 and 500 characters."),
  first_name: firstName,
  night: z.number().int().min(1).max(30).nullish().transform((v) => v ?? null),
});

export const ReportInput = z.object({
  target_type: z.enum(["iftar_event", "question", "answer", "ayah"]),
  target_id: z.string().trim().min(1).max(64),
  reason: z.string().trim().min(1, "Add a short reason.").max(500, "Reason must be 500 characters or fewer."),
});
