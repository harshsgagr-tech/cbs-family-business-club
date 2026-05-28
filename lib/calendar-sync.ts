import { db } from "@/lib/db";
import { categoryFromString } from "@/lib/categories";
import { slugify, uniqueSlug } from "@/lib/slug";
import {
  getCalendarId,
  listEvents,
  type GoogleEvent,
} from "@/lib/google-calendar";

function parseWhen(g: GoogleEvent): { start: Date; end: Date; tz: string } | null {
  const tz = g.start?.timeZone ?? g.end?.timeZone ?? "America/New_York";
  const startStr = g.start?.dateTime ?? g.start?.date;
  const endStr = g.end?.dateTime ?? g.end?.date ?? startStr;
  if (!startStr || !endStr) return null;
  return { start: new Date(startStr), end: new Date(endStr), tz };
}

/**
 * Map a Google event to our row. Category is inferred from a `[category:X]`
 * tag inside the description if present, else from extendedProperties.shared.category.
 */
function inferCategory(g: GoogleEvent): string {
  const ext = g.extendedProperties?.shared?.category;
  if (ext) return ext;
  const match = (g.description ?? "").match(/\[category:\s*([a-zA-Z_]+)\]/i);
  return match?.[1] ?? "PANEL";
}

function isVirtualEvent(g: GoogleEvent): boolean {
  if (g.hangoutLink) return true;
  if (g.conferenceData?.entryPoints?.length) return true;
  const loc = (g.location ?? "").toLowerCase();
  return /(zoom|teams|meet|virtual|online)/.test(loc);
}

function meetingUrlOf(g: GoogleEvent): string | undefined {
  if (g.hangoutLink) return g.hangoutLink;
  const ep = g.conferenceData?.entryPoints?.find((e) => e.entryPointType === "video");
  return ep?.uri ?? undefined;
}

export type SyncReport = {
  upserted: number;
  cancelled: number;
  skipped: number;
  fullResync: boolean;
};

export async function syncCalendar(): Promise<SyncReport> {
  const calendarId = getCalendarId();
  const state = await db.syncState.upsert({
    where: { calendarId },
    create: { calendarId },
    update: {},
  });

  let result = await listEvents({ syncToken: state.syncToken });
  let fullResync = false;
  if (result.needsFullResync) {
    fullResync = true;
    result = await listEvents({ syncToken: null });
  }

  const report: SyncReport = { upserted: 0, cancelled: 0, skipped: 0, fullResync };

  // Preload existing slugs to keep them unique across upserts.
  const existingSlugs = new Set(
    (await db.event.findMany({ select: { slug: true } })).map((e) => e.slug)
  );

  for (const g of result.events) {
    if (!g.id) {
      report.skipped += 1;
      continue;
    }

    if (g.status === "cancelled") {
      const existing = await db.event.findUnique({ where: { googleEventId: g.id } });
      if (existing) {
        await db.event.update({
          where: { id: existing.id },
          data: { status: "CANCELLED", lastSyncedAt: new Date() },
        });
        report.cancelled += 1;
      } else {
        report.skipped += 1;
      }
      continue;
    }

    const when = parseWhen(g);
    if (!when) {
      report.skipped += 1;
      continue;
    }

    const existing = await db.event.findUnique({ where: { googleEventId: g.id } });
    const baseSlug = slugify(g.summary ?? "event");
    const slug = existing?.slug ?? uniqueSlug(baseSlug, existingSlugs);
    existingSlugs.add(slug);

    const data = {
      slug,
      googleEventId: g.id,
      googleCalendarId: calendarId,
      googleEtag: g.etag ?? null,
      googleHtmlLink: g.htmlLink ?? null,
      title: g.summary ?? "Untitled event",
      description: g.description ?? null,
      startsAt: when.start,
      endsAt: when.end,
      timezone: when.tz,
      location: g.location ?? null,
      isVirtual: isVirtualEvent(g),
      meetingUrl: meetingUrlOf(g) ?? null,
      category: categoryFromString(inferCategory(g)),
      status: "APPROVED" as const,
      source: "google" as const,
      lastSyncedAt: new Date(),
    };

    if (existing) {
      await db.event.update({ where: { id: existing.id }, data });
    } else {
      await db.event.create({ data });
    }
    report.upserted += 1;
  }

  await db.syncState.update({
    where: { calendarId },
    data: {
      syncToken: result.nextSyncToken ?? null,
      lastFullSync: fullResync ? new Date() : state.lastFullSync,
    },
  });

  return report;
}
