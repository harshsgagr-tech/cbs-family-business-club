/** True when the club Google Calendar pull (service account) is configured. */
export function isClubGoogleCalendarConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CALENDAR_ID && process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
}

export function getPublicFeedUrl(): string {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return `${base}/calendar.ics`;
}
