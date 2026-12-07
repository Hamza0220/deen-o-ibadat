import { sampleEvents, sampleSignups } from "./sample-data";
import { DEMO_PREVIEW_MARKER, IFTAR_CATEGORIES } from "./types";
import type { EventInput, IftarCategory, IftarEvent, IftarReport, IftarSignup, SignupInput } from "./types";

const STORAGE_KEY = "dio:iftar:local-demo:v1";

type DemoStore = {
  events: IftarEvent[];
  signups: IftarSignup[];
  reports: IftarReport[];
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const NAME_PATTERN = /^\p{L}+(?:[-'’]\p{L}+)*$/u;
const CATEGORY_KEYS = new Set<IftarCategory>(IFTAR_CATEGORIES.map(({ key }) => key));

function assertUuid(value: string, label: string): void {
  if (typeof value !== "string" || !UUID_PATTERN.test(value)) throw new Error(`${label} must be a valid event identifier.`);
}

function localToday(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function normalizeEventInput(input: EventInput): EventInput {
  if (!input || typeof input !== "object") throw new Error("Enter all event details.");
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const event_time = typeof input.event_time === "string" ? input.event_time.trim() : "";
  const area = typeof input.area === "string" ? input.area.trim() : "";
  const event_date = typeof input.event_date === "string" ? input.event_date.trim() : "";
  const headcount = input.headcount;
  if (title.length < 3 || title.length > 80) throw new Error("Title must be between 3 and 80 characters.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(event_date)) throw new Error("Choose a valid date in year-month-day format.");
  const parsedDate = new Date(`${event_date}T00:00:00.000Z`);
  if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== event_date) {
    throw new Error("Choose a valid calendar date.");
  }
  if (event_date < localToday()) throw new Error("Choose today or a later date.");
  if (event_time.length < 1 || event_time.length > 40) throw new Error("Time is required and must be 40 characters or fewer.");
  if (area.length < 2 || area.length > 80) throw new Error("Area must be between 2 and 80 characters.");
  if (!Number.isInteger(headcount) || headcount < 1 || headcount > 500) throw new Error("Expected people must be a whole number from 1 to 500.");
  return { title, event_date, event_time, area, headcount };
}

function normalizeSignupInput(input: SignupInput): SignupInput {
  if (!input || typeof input !== "object" || !CATEGORY_KEYS.has(input.category)) {
    throw new Error("Choose a valid sign-up category.");
  }
  const rawName = input.first_name;
  if (rawName !== null && rawName !== undefined && typeof rawName !== "string") {
    throw new Error("First name must be text.");
  }
  const firstName = typeof rawName === "string" ? rawName.trim() : null;
  if (input.category !== "extra_plate" && !firstName) {
    throw new Error("Add one first name for a contribution.");
  }
  if (firstName && firstName.length > 40) throw new Error("First name must be 40 characters or fewer.");
  if (firstName && !NAME_PATTERN.test(firstName)) {
    throw new Error("Use one first name only. Letters, a hyphen, or an apostrophe are allowed; spaces and contact details are not.");
  }
  if (!Number.isInteger(input.plates) || input.plates < 1 || input.plates > 20) {
    throw new Error("Plates must be a whole number from 1 to 20.");
  }
  const note = typeof input.note === "string" ? input.note.trim() : input.note;
  if (note !== null && note !== undefined && (typeof note !== "string" || note.length > 120)) {
    throw new Error("Note must be 120 characters or fewer.");
  }
  return {
    first_name: firstName || null,
    category: input.category,
    plates: input.plates,
    note: note || null,
  };
}

function freshStore(): DemoStore {
  return {
    events: structuredClone(sampleEvents),
    signups: structuredClone(sampleSignups),
    reports: [],
  };
}

function readStore(): DemoStore {
  if (typeof window === "undefined") throw new Error("Local demo data is available in your browser only.");
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return freshStore();
  const value: unknown = JSON.parse(raw);
  if (!value || typeof value !== "object" || !("events" in value) || !Array.isArray(value.events)
    || !("signups" in value) || !Array.isArray(value.signups) || !("reports" in value) || !Array.isArray(value.reports)) {
    throw new Error("Your local demo data could not be read. Clear this site's storage and try again.");
  }
  return value as DemoStore;
}

function writeStore(store: DemoStore): void {
  if (typeof window === "undefined") throw new Error("Local demo data is available in your browser only.");
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    window.dispatchEvent(new CustomEvent("iftar-demo-updated"));
  } catch {
    throw new Error("Your browser could not save this demo data. Check available storage and try again.");
  }
}

function newId(): string {
  if (typeof crypto === "undefined" || typeof crypto.randomUUID !== "function") {
    throw new Error("This browser cannot create a valid demo identifier. Try a modern browser.");
  }
  return crypto.randomUUID();
}

export async function listEvents(): Promise<IftarEvent[]> {
  return readStore().events;
}

export async function getEvent(id: string): Promise<IftarEvent | null> {
  if (!UUID_PATTERN.test(id)) return null;
  return readStore().events.find((event) => event.id === id) ?? null;
}

export async function listSignups(eventId: string): Promise<IftarSignup[]> {
  if (!UUID_PATTERN.test(eventId)) return [];
  return readStore().signups.filter((signup) => signup.event_id === eventId);
}

export async function createEvent(input: EventInput): Promise<{ event: IftarEvent; previewMarker: string }> {
  const validInput = normalizeEventInput(input);
  const event: IftarEvent = {
    ...validInput,
    id: newId(),
    status: "open",
    created_at: new Date().toISOString(),
  };
  const store = readStore();
  store.events = [event, ...store.events];
  writeStore(store);
  return { event, previewMarker: DEMO_PREVIEW_MARKER };
}

export async function editEvent(id: string, input: EventInput): Promise<IftarEvent> {
  assertUuid(id, "Event identifier");
  const validInput = normalizeEventInput(input);
  const store = readStore();
  const index = store.events.findIndex((event) => event.id === id);
  if (index < 0) throw new Error("We couldn't find this iftar. Check the link.");
  store.events[index] = { ...store.events[index], ...validInput };
  writeStore(store);
  return store.events[index];
}

export async function setEventStatus(id: string, status: "open" | "closed"): Promise<IftarEvent> {
  assertUuid(id, "Event identifier");
  if (status !== "open" && status !== "closed") throw new Error("Choose a valid event status.");
  const store = readStore();
  const index = store.events.findIndex((event) => event.id === id);
  if (index < 0) throw new Error("We couldn't find this iftar. Check the link.");
  store.events[index] = { ...store.events[index], status };
  writeStore(store);
  return store.events[index];
}

export async function createSignup(eventId: string, input: SignupInput): Promise<IftarSignup> {
  assertUuid(eventId, "Event identifier");
  const validInput = normalizeSignupInput(input);
  const store = readStore();
  const event = store.events.find((item) => item.id === eventId);
  if (!event) throw new Error("We couldn't find this iftar. Check the link.");
  if (event.status === "closed") throw new Error("This iftar is closed. JazakAllahu khair to everyone who helped.");
  const signup: IftarSignup = {
    id: newId(),
    event_id: eventId,
    ...validInput,
    created_at: new Date().toISOString(),
  };
  store.signups = [signup, ...store.signups];
  writeStore(store);
  return signup;
}

export async function removeSignup(signupId: string): Promise<void> {
  assertUuid(signupId, "Sign-up identifier");
  const store = readStore();
  store.signups = store.signups.filter((signup) => signup.id !== signupId);
  writeStore(store);
}

export async function reportEvent(eventId: string, reason: string): Promise<IftarReport> {
  assertUuid(eventId, "Event identifier");
  const trimmedReason = typeof reason === "string" ? reason.trim() : "";
  if (trimmedReason.length < 1 || trimmedReason.length > 500) {
    throw new Error("Report reason must be between 1 and 500 characters.");
  }
  const store = readStore();
  if (!store.events.some((event) => event.id === eventId)) throw new Error("We couldn't find this iftar. Check the link.");
  const report: IftarReport = {
    id: newId(),
    target_type: "iftar_event",
    target_id: eventId,
    reason: trimmedReason,
    created_at: new Date().toISOString(),
  };
  store.reports = [report, ...store.reports];
  writeStore(store);
  return report;
}
