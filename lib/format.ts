import { format, formatDistanceToNow, isSameDay, isToday, isTomorrow } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";

export const DEFAULT_TZ = process.env.NEXT_PUBLIC_DEFAULT_TZ ?? "America/New_York";

export function fmtDate(d: Date | string, fmt = "EEE, MMM d") {
  return formatInTimeZone(new Date(d), DEFAULT_TZ, fmt);
}

export function fmtTime(d: Date | string) {
  return formatInTimeZone(new Date(d), DEFAULT_TZ, "h:mm a");
}

export function fmtDateLong(d: Date | string) {
  return formatInTimeZone(new Date(d), DEFAULT_TZ, "EEEE, MMMM d, yyyy");
}

export function fmtRange(start: Date | string, end: Date | string) {
  const s = new Date(start);
  const e = new Date(end);
  if (isSameDay(s, e)) {
    return `${fmtTime(s)} – ${fmtTime(e)}`;
  }
  return `${fmtDate(s, "MMM d, h:mm a")} – ${fmtDate(e, "MMM d, h:mm a")}`;
}

export function fmtRelativeDay(d: Date | string) {
  const date = new Date(d);
  if (isToday(date)) return "Today";
  if (isTomorrow(date)) return "Tomorrow";
  return fmtDate(date, "EEEE, MMM d");
}

export function fmtUntil(d: Date | string) {
  return formatDistanceToNow(new Date(d), { addSuffix: true });
}

export function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** Value for HTML `datetime-local` inputs in the site timezone. */
export function toDatetimeLocalValue(d: Date | string, tz = DEFAULT_TZ): string {
  return formatInTimeZone(new Date(d), tz, "yyyy-MM-dd'T'HH:mm");
}

export function monthKey(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export { format };
