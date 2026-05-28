/**
 * Minimal RFC 5545 .ics generator. No external dependency.
 */

function toIcsDate(d: Date): string {
  // YYYYMMDDTHHmmssZ
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    d.getUTCFullYear().toString() +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) +
    "T" +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    pad(d.getUTCSeconds()) +
    "Z"
  );
}

function escape(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function fold(line: string): string {
  // RFC 5545 line folding at 75 octets.
  const max = 73;
  if (line.length <= max) return line;
  const parts: string[] = [];
  let i = 0;
  while (i < line.length) {
    parts.push((i === 0 ? "" : " ") + line.slice(i, i + max));
    i += max;
  }
  return parts.join("\r\n");
}

type IcsEvent = {
  uid: string;
  title: string;
  description?: string | null;
  location?: string | null;
  url?: string;
  startsAt: Date;
  endsAt: Date;
  status?: "CONFIRMED" | "CANCELLED" | "TENTATIVE";
  lastModified?: Date;
};

function vevent(e: IcsEvent, now: Date): string[] {
  return [
    "BEGIN:VEVENT",
    `UID:${e.uid}@cbs-fbc`,
    `DTSTAMP:${toIcsDate(now)}`,
    `DTSTART:${toIcsDate(e.startsAt)}`,
    `DTEND:${toIcsDate(e.endsAt)}`,
    e.lastModified ? `LAST-MODIFIED:${toIcsDate(e.lastModified)}` : null,
    `SUMMARY:${escape(e.title)}`,
    e.description ? `DESCRIPTION:${escape(e.description)}` : null,
    e.location ? `LOCATION:${escape(e.location)}` : null,
    e.url ? `URL:${escape(e.url)}` : null,
    `STATUS:${e.status ?? "CONFIRMED"}`,
    "END:VEVENT",
  ].filter(Boolean) as string[];
}

export function buildIcs(event: IcsEvent): string {
  const now = new Date();
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CBS Family Business Club//Event Hub//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...vevent(event, now),
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

/**
 * Build a subscribable VCALENDAR with many VEVENTs. This is what calendar
 * apps like Google / Apple / Outlook poll periodically when a user subscribes
 * to the feed URL.
 */
export function buildIcsCalendar(
  events: IcsEvent[],
  opts: { name: string; description?: string; ttlMinutes?: number } = {
    name: "CBS Family Business Club",
  }
): string {
  const now = new Date();
  const ttl = opts.ttlMinutes ?? 60;
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CBS Family Business Club//Event Hub//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escape(opts.name)}`,
    opts.description ? `X-WR-CALDESC:${escape(opts.description)}` : null,
    `X-WR-TIMEZONE:${process.env.NEXT_PUBLIC_DEFAULT_TZ ?? "America/New_York"}`,
    `REFRESH-INTERVAL;VALUE=DURATION:PT${ttl}M`,
    `X-PUBLISHED-TTL:PT${ttl}M`,
    ...events.flatMap((e) => vevent(e, now)),
    "END:VCALENDAR",
  ].filter(Boolean) as string[];
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function googleCalDeepLink(event: {
  title: string;
  description?: string | null;
  location?: string | null;
  startsAt: Date;
  endsAt: Date;
}): string {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${toIcsDate(event.startsAt)}/${toIcsDate(event.endsAt)}`,
  });
  if (event.description) params.set("details", event.description);
  if (event.location) params.set("location", event.location);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Subscribe-to-calendar deep links. These open the user's calendar app and
 * prompt them to subscribe to the feed at `icsUrl`. The subscription is live:
 * the user's app will re-poll the URL on its own schedule.
 */
export function subscribeLinks(icsUrl: string) {
  const httpUrl = icsUrl.startsWith("http") ? icsUrl : `https://${icsUrl}`;
  const webcalUrl = httpUrl.replace(/^https?:\/\//, "webcal://");
  return {
    httpUrl,
    webcalUrl,
    google: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcalUrl)}`,
    // iOS / macOS Calendar handles `webcal://` directly.
    apple: webcalUrl,
    // Outlook on the web — works for outlook.live.com and Outlook 365 users.
    outlook: `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(httpUrl)}&name=${encodeURIComponent("CBS Family Business Club")}`,
    outlook365: `https://outlook.office.com/calendar/0/addfromweb?url=${encodeURIComponent(httpUrl)}&name=${encodeURIComponent("CBS Family Business Club")}`,
  };
}

export function outlookDeepLink(event: {
  title: string;
  description?: string | null;
  location?: string | null;
  startsAt: Date;
  endsAt: Date;
}): string {
  const params = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: event.title,
    startdt: event.startsAt.toISOString(),
    enddt: event.endsAt.toISOString(),
  });
  if (event.description) params.set("body", event.description);
  if (event.location) params.set("location", event.location);
  return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`;
}
