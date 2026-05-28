/**
 * Google Calendar client.
 *
 * Reads: use a service account with read-only scope. The shared club calendar
 * must be shared with the service account email ("Make changes to events" if
 * write-back is required, otherwise "See all event details").
 *
 * Writes (event creation on approval): see writeEvent() below — currently
 * stubbed. Two viable paths, picked per deployment:
 *   1. Domain-wide delegation: service account impersonates the calendar owner.
 *   2. OAuth: an admin signs in once, we store their refresh token, and the
 *      app writes as that admin.
 *
 * Whichever we pick, only the writeEvent function needs to change.
 */

import { google, calendar_v3 } from "googleapis";

export type GoogleEvent = calendar_v3.Schema$Event;

const READ_SCOPES = ["https://www.googleapis.com/auth/calendar.readonly"];
const WRITE_SCOPES = ["https://www.googleapis.com/auth/calendar"];

let cachedClient: calendar_v3.Calendar | null = null;
let cachedWriteClient: calendar_v3.Calendar | null = null;

function getServiceAccountCredentials() {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw) {
    throw new Error(
      "GOOGLE_SERVICE_ACCOUNT_JSON is not set. See README for the service-account setup."
    );
  }
  try {
    return JSON.parse(raw);
  } catch {
    // Allow base64-encoded JSON for environments that mangle multiline values.
    try {
      return JSON.parse(Buffer.from(raw, "base64").toString("utf8"));
    } catch {
      throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON is not valid JSON or base64-JSON.");
    }
  }
}

export function getCalendarClient(): calendar_v3.Calendar {
  if (cachedClient) return cachedClient;
  const credentials = getServiceAccountCredentials();
  const auth = new google.auth.JWT({
    email: credentials.client_email,
    key: credentials.private_key,
    scopes: READ_SCOPES,
  });
  cachedClient = google.calendar({ version: "v3", auth });
  return cachedClient;
}

export function getCalendarId(): string {
  const id = process.env.GOOGLE_CALENDAR_ID;
  if (!id) throw new Error("GOOGLE_CALENDAR_ID is not set.");
  return id;
}

/** Service account can create/delete on the shared calendar (needs "Make changes" share). */
export function isGoogleCalendarWriteEnabled(): boolean {
  return (
    Boolean(process.env.GOOGLE_SERVICE_ACCOUNT_JSON && process.env.GOOGLE_CALENDAR_ID) &&
    process.env.GOOGLE_WRITE_MODE === "service-account"
  );
}

function getWriteCalendarClient(): calendar_v3.Calendar {
  if (cachedWriteClient) return cachedWriteClient;
  const credentials = getServiceAccountCredentials();
  const auth = new google.auth.JWT({
    email: credentials.client_email,
    key: credentials.private_key,
    scopes: WRITE_SCOPES,
  });
  cachedWriteClient = google.calendar({ version: "v3", auth });
  return cachedWriteClient;
}

export type ListResult = {
  events: GoogleEvent[];
  nextSyncToken?: string | null;
};

/**
 * Incremental list using syncToken when present, else a full window fetch.
 * Handles HTTP 410 by signalling that a full resync is needed.
 */
export async function listEvents(opts: {
  syncToken?: string | null;
  fullWindowDays?: number;
}): Promise<ListResult & { needsFullResync?: boolean }> {
  const calendar = getCalendarClient();
  const calendarId = getCalendarId();
  const fullWindowDays = opts.fullWindowDays ?? 365;

  const params: calendar_v3.Params$Resource$Events$List = opts.syncToken
    ? { calendarId, syncToken: opts.syncToken, singleEvents: true }
    : {
        calendarId,
        singleEvents: true,
        orderBy: "startTime",
        timeMin: new Date(Date.now() - 1000 * 60 * 60 * 24 * 60).toISOString(), // last 60 days
        timeMax: new Date(
          Date.now() + 1000 * 60 * 60 * 24 * fullWindowDays
        ).toISOString(),
      };

  const events: GoogleEvent[] = [];
  let pageToken: string | undefined;
  let nextSyncToken: string | null | undefined;

  try {
    do {
      const res = await calendar.events.list({ ...params, pageToken, maxResults: 250 });
      events.push(...(res.data.items ?? []));
      pageToken = res.data.nextPageToken ?? undefined;
      nextSyncToken = res.data.nextSyncToken ?? nextSyncToken;
    } while (pageToken);
  } catch (err: unknown) {
    const code = (err as { code?: number })?.code;
    if (code === 410) {
      return { events: [], nextSyncToken: null, needsFullResync: true };
    }
    throw err;
  }

  return { events, nextSyncToken };
}

/**
 * Subscribe to push notifications. Returns the channel metadata to persist.
 * The webhook will receive POSTs to `${WEBHOOK_URL}` whenever the calendar changes.
 */
export async function watchCalendar(channelId: string, webhookUrl: string) {
  const calendar = getCalendarClient();
  const res = await calendar.events.watch({
    calendarId: getCalendarId(),
    requestBody: {
      id: channelId,
      type: "web_hook",
      address: webhookUrl,
      token: process.env.GOOGLE_WEBHOOK_TOKEN,
    },
  });
  return res.data;
}

export async function stopWatch(channelId: string, resourceId: string) {
  const calendar = getCalendarClient();
  await calendar.channels.stop({
    requestBody: { id: channelId, resourceId },
  });
}

/**
 * STUB — write-back to Google Calendar.
 *
 * Service-account JWTs cannot directly create events on a calendar owned by a
 * personal Google account without either:
 *   - Domain-wide delegation (Google Workspace admin step), or
 *   - The calendar being owned by the service account with sharing inverted.
 *
 * Until that decision is made, we return a deterministic stub id and log so
 * the approval flow works end-to-end. Replace this function once the
 * deployment path is chosen.
 */
export async function writeEvent(payload: {
  title: string;
  description?: string;
  startsAt: Date;
  endsAt: Date;
  timezone: string;
  location?: string;
  meetingUrl?: string;
}): Promise<{ googleEventId: string; htmlLink?: string; stubbed: boolean }> {
  if (process.env.GOOGLE_WRITE_MODE === "domain-wide") {
    // Future: build an impersonating client and call events.insert here.
    throw new Error("Domain-wide write path is not yet wired. See lib/google-calendar.ts");
  }

  const stubId = `stub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  console.warn(
    "[google-calendar] writeEvent is stubbed — set GOOGLE_WRITE_MODE and configure delegation before launch.",
    { title: payload.title, startsAt: payload.startsAt }
  );
  return { googleEventId: stubId, stubbed: true };
}

export type GoogleDeleteResult = {
  deleted: boolean;
  stubbed: boolean;
  skipped: boolean;
};

/**
 * Remove an event from the club Google Calendar. Skips stub IDs created locally.
 * When GOOGLE_WRITE_MODE is not `service-account`, logs and returns stubbed (local
 * cancel still proceeds).
 */
export type GoogleUpdateResult = {
  updated: boolean;
  stubbed: boolean;
  skipped: boolean;
};

export async function updateGoogleEvent(
  googleEventId: string | null | undefined,
  payload: {
    title: string;
    description?: string;
    startsAt: Date;
    endsAt: Date;
    timezone: string;
    location?: string;
    meetingUrl?: string;
  }
): Promise<GoogleUpdateResult> {
  if (!googleEventId || googleEventId.startsWith("stub-")) {
    return { updated: false, stubbed: true, skipped: true };
  }

  if (!isGoogleCalendarWriteEnabled()) {
    console.warn("[google-calendar] updateEvent stubbed", { googleEventId, title: payload.title });
    return { updated: false, stubbed: true, skipped: false };
  }

  try {
    const calendar = getWriteCalendarClient();
    await calendar.events.patch({
      calendarId: getCalendarId(),
      eventId: googleEventId,
      requestBody: {
        summary: payload.title,
        description: payload.description,
        location: payload.location,
        start: { dateTime: payload.startsAt.toISOString(), timeZone: payload.timezone },
        end: { dateTime: payload.endsAt.toISOString(), timeZone: payload.timezone },
        ...(payload.meetingUrl
          ? {
              conferenceData: {
                entryPoints: [{ entryPointType: "video", uri: payload.meetingUrl }],
              },
            }
          : {}),
      },
    });
    return { updated: true, stubbed: false, skipped: false };
  } catch (err) {
    console.error("[google-calendar] updateEvent failed", err);
    throw err;
  }
}

export async function deleteGoogleEvent(
  googleEventId: string | null | undefined
): Promise<GoogleDeleteResult> {
  if (!googleEventId || googleEventId.startsWith("stub-")) {
    return { deleted: false, stubbed: true, skipped: true };
  }

  if (!isGoogleCalendarWriteEnabled()) {
    console.warn(
      "[google-calendar] deleteEvent stubbed — set GOOGLE_WRITE_MODE=service-account and share the calendar with the service account.",
      { googleEventId }
    );
    return { deleted: false, stubbed: true, skipped: false };
  }

  try {
    const calendar = getWriteCalendarClient();
    await calendar.events.delete({
      calendarId: getCalendarId(),
      eventId: googleEventId,
    });
    return { deleted: true, stubbed: false, skipped: false };
  } catch (err) {
    console.error("[google-calendar] deleteEvent failed", err);
    throw err;
  }
}
