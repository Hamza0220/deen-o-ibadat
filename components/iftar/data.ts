import { ApiError, apiFetch, jsonBody } from "@/lib/api-client";
import { LIVE_BACKEND, subscribeToTables } from "@/lib/supabase/browser";
import * as local from "./local-data";
import { DEMO_PREVIEW_MARKER } from "./types";
import type { EventInput, IftarEvent, IftarReport, IftarSignup, SignupInput } from "./types";

/**
 * Iftar Table data. With Supabase set up (LIVE_BACKEND) every call goes to our
 * API routes; otherwise the local demo in this browser is used.
 *
 * In live mode the "marker" is the event's secret admin token: the server
 * returns it once at creation and checks it on every admin change.
 */

export { LIVE_BACKEND };

export function subscribeToIftarUpdates(onUpdate: () => void): () => void {
  if (!LIVE_BACKEND) {
    window.addEventListener("storage", onUpdate);
    window.addEventListener("iftar-demo-updated", onUpdate);
    return () => {
      window.removeEventListener("storage", onUpdate);
      window.removeEventListener("iftar-demo-updated", onUpdate);
    };
  }
  return subscribeToTables("iftar", ["iftar_events", "iftar_signups"], onUpdate, { pollSeconds: 30 });
}

export async function listEvents(): Promise<IftarEvent[]> {
  if (!LIVE_BACKEND) return local.listEvents();
  return (await apiFetch<{ events: IftarEvent[] }>("/api/iftar/events")).events;
}

type EventData = { event: IftarEvent; signups: IftarSignup[] } | null;

/** getEvent and listSignups share one request. */
const pending = new Map<string, Promise<EventData>>();
function eventData(id: string): Promise<EventData> {
  let request = pending.get(id);
  if (!request) {
    request = apiFetch<{ event: IftarEvent; signups: IftarSignup[] }>(`/api/iftar/events/${id}`)
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      })
      .finally(() => window.setTimeout(() => pending.delete(id), 500));
    pending.set(id, request);
  }
  return request;
}

export async function getEvent(id: string): Promise<IftarEvent | null> {
  if (!LIVE_BACKEND) return local.getEvent(id);
  return (await eventData(id))?.event ?? null;
}

export async function listSignups(eventId: string): Promise<IftarSignup[]> {
  if (!LIVE_BACKEND) return local.listSignups(eventId);
  return (await eventData(eventId))?.signups ?? [];
}

export async function createEvent(input: EventInput): Promise<{ event: IftarEvent; previewMarker: string }> {
  if (!LIVE_BACKEND) return local.createEvent(input);
  const result = await apiFetch<{ event: IftarEvent; adminToken: string }>("/api/iftar/events", {
    method: "POST",
    body: jsonBody(input),
  });
  return { event: result.event, previewMarker: result.adminToken };
}

/** True when `marker` opens the admin page of this event. */
export async function checkAdminMarker(id: string, marker: string | undefined): Promise<boolean> {
  if (!marker) return false;
  if (!LIVE_BACKEND) return marker === DEMO_PREVIEW_MARKER;
  try {
    await apiFetch(`/api/iftar/events/${id}/admin`, { method: "POST", body: jsonBody({ token: marker }) });
    return true;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 403 || error.status === 404)) return false;
    throw error;
  }
}

export async function editEvent(id: string, input: EventInput, token = ""): Promise<IftarEvent> {
  if (!LIVE_BACKEND) return local.editEvent(id, input);
  const result = await apiFetch<{ event: IftarEvent }>(`/api/iftar/events/${id}`, {
    method: "PATCH",
    body: jsonBody({ ...input, token }),
  });
  return result.event;
}

export async function setEventStatus(id: string, status: "open" | "closed", token = ""): Promise<IftarEvent> {
  if (!LIVE_BACKEND) return local.setEventStatus(id, status);
  const result = await apiFetch<{ event: IftarEvent }>(`/api/iftar/events/${id}`, {
    method: "PATCH",
    body: jsonBody({ status, token }),
  });
  return result.event;
}

export async function createSignup(eventId: string, input: SignupInput): Promise<IftarSignup> {
  if (!LIVE_BACKEND) return local.createSignup(eventId, input);
  const result = await apiFetch<{ signup: IftarSignup }>(`/api/iftar/events/${eventId}/signups`, {
    method: "POST",
    body: jsonBody(input),
  });
  return result.signup;
}

export async function removeSignup(signupId: string, token = ""): Promise<void> {
  if (!LIVE_BACKEND) return local.removeSignup(signupId);
  await apiFetch(`/api/iftar/signups/${signupId}`, { method: "DELETE", body: jsonBody({ token }) });
}

export async function reportEvent(eventId: string, reason: string): Promise<IftarReport> {
  if (!LIVE_BACKEND) return local.reportEvent(eventId, reason);
  await apiFetch("/api/report", {
    method: "POST",
    body: jsonBody({ target_type: "iftar_event", target_id: eventId, reason }),
  });
  return { id: "", target_type: "iftar_event", target_id: eventId, reason, created_at: new Date().toISOString() };
}
