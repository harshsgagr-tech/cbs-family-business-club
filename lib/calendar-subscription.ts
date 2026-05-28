/** Client-side only — tracks that the user completed a subscribe flow on this device. */

export const CALENDAR_SUBSCRIPTION_KEY = "fbc-calendar-subscription-v1";

export type CalendarProvider =
  | "google"
  | "apple"
  | "outlook"
  | "outlook365"
  | "ical"
  | "other";

export type CalendarSubscriptionState = {
  connected: boolean;
  provider: CalendarProvider;
  providerLabel: string;
  connectedAt: string;
  feedUrl: string;
};

export const PROVIDER_LABELS: Record<CalendarProvider, string> = {
  google: "Google Calendar",
  apple: "Apple Calendar",
  outlook: "Outlook",
  outlook365: "Outlook 365",
  ical: "iCal feed",
  other: "Calendar app",
};

export function parseSubscription(raw: string | null): CalendarSubscriptionState | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as CalendarSubscriptionState;
    if (data?.connected && data.provider && data.connectedAt) return data;
  } catch {
    /* ignore */
  }
  return null;
}
