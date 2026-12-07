// TEMPORARY sample data - will be replaced by API calls (docs/technical-spec.md Section 4.2)
import type { IftarEvent, IftarSignup } from "./types";

export const sampleEvents: IftarEvent[] = [
  {
    id: "a47f4912-5320-4ad5-9f76-8c71ce33a101",
    title: "Friday iftar at Masjid Noor",
    event_date: "2027-03-05",
    event_time: "Maghrib, about 6:05 PM",
    area: "Gulshan Block 5",
    headcount: 20,
    status: "open",
    created_at: "2027-02-24T10:00:00.000Z",
  },
  {
    id: "b12a98e1-9371-4e3a-91c2-4f30a2291102",
    title: "Community iftar in the garden",
    event_date: "2027-03-02",
    event_time: "At sunset",
    area: "North Nazimabad, Block H",
    headcount: 14,
    status: "closed",
    created_at: "2027-02-20T11:00:00.000Z",
  },
  {
    id: "c3c8d1d9-7d72-4e5f-b10c-e18c4b4f3303",
    title: "A table with room for everyone",
    event_date: "2027-03-11",
    event_time: "Maghrib",
    area: "Near the community centre",
    headcount: 12,
    status: "open",
    created_at: "2027-02-25T09:00:00.000Z",
  },
];

export const sampleSignups: IftarSignup[] = [
  {
    id: "d40f5d5f-1554-4848-8906-fb301a114401",
    event_id: sampleEvents[0].id,
    first_name: "Amina",
    category: "main",
    plates: 6,
    note: "Vegetable stew",
    created_at: "2027-02-25T14:30:00.000Z",
  },
  {
    id: "e51a9a22-b748-4e0a-b3bc-9f2f5d225502",
    event_id: sampleEvents[0].id,
    first_name: "Yusuf",
    category: "rice_bread",
    plates: 8,
    note: "Rice",
    created_at: "2027-02-25T15:10:00.000Z",
  },
  {
    id: "f6230c33-c859-4f1b-a4cd-a03a6e336603",
    event_id: sampleEvents[0].id,
    first_name: "Samira",
    category: "dates_drinks",
    plates: 10,
    note: "",
    created_at: "2027-02-25T16:05:00.000Z",
  },
  {
    id: "a7341d44-d96a-402c-b5de-b14b7f447704",
    event_id: sampleEvents[0].id,
    first_name: "Ibrahim",
    category: "dessert",
    plates: 5,
    note: "Fruit",
    created_at: "2027-02-25T17:00:00.000Z",
  },
  {
    id: "b8452e55-ea07-413d-86ef-c25c80558805",
    event_id: sampleEvents[1].id,
    first_name: "Maryam",
    category: "main",
    plates: 7,
    note: "",
    created_at: "2027-02-21T12:00:00.000Z",
  },
];
