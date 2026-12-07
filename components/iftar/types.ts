export type IftarEvent = {
  id: string;
  title: string;
  event_date: string;
  event_time: string;
  area: string;
  headcount: number;
  status: "open" | "closed";
  created_at: string;
};

export type IftarCategory = "main" | "rice_bread" | "dates_drinks" | "dessert" | "extra_plate";

export type IftarSignup = {
  id: string;
  event_id: string;
  first_name: string | null;
  category: IftarCategory;
  plates: number;
  note: string | null;
  created_at: string;
};

export type IftarReport = {
  id: string;
  target_type: "iftar_event";
  target_id: string;
  reason: string;
  created_at: string;
};

export type EventInput = Pick<IftarEvent, "title" | "event_date" | "event_time" | "area" | "headcount">;
export type SignupInput = Pick<IftarSignup, "first_name" | "category" | "plates" | "note">;

export const IFTAR_CATEGORIES: { key: IftarCategory; label: string }[] = [
  { key: "main", label: "Mains" },
  { key: "rice_bread", label: "Rice or bread" },
  { key: "dates_drinks", label: "Dates and drinks" },
  { key: "dessert", label: "Dessert" },
  { key: "extra_plate", label: "Extra plates" },
];

export const DEMO_PREVIEW_MARKER = "iftar-preview";
