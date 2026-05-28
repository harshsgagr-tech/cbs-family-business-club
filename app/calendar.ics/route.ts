import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { buildIcsCalendar } from "@/lib/ics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Public, subscribable iCal feed for the CBS Family Business Club.
 *
 * Anyone with this URL can subscribe in Google / Apple / Outlook. The feed
 * stays live — adding a new approved event makes it appear in every
 * subscriber's calendar on their next poll. Cancelled events are emitted
 * with STATUS:CANCELLED so subscribed apps remove them.
 *
 * No auth on purpose: this is the analogue of a public Google Calendar URL.
 */
export async function GET() {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  // 60 days back (so recently-past events stay visible to subscribers),
  // 18 months forward.
  const since = new Date(Date.now() - 1000 * 60 * 60 * 24 * 60);
  const until = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30 * 18);

  const events = await db.event.findMany({
    where: {
      status: { in: ["APPROVED", "CANCELLED"] },
      startsAt: { gte: since, lte: until },
    },
    orderBy: { startsAt: "asc" },
    take: 1000,
  });

  const ics = buildIcsCalendar(
    events.map((e) => ({
      uid: e.id,
      title: e.title,
      description: e.description,
      location: e.location,
      url: `${base}/events/${e.slug}`,
      startsAt: e.startsAt,
      endsAt: e.endsAt,
      status: e.status === "CANCELLED" ? "CANCELLED" : "CONFIRMED",
      lastModified: e.updatedAt,
    })),
    {
      name: "CBS Family Business Club",
      description:
        "Panels, mixers, treks, workshops, and guest speakers from the Family Business Club at Columbia Business School.",
      ttlMinutes: 60,
    }
  );

  return new NextResponse(ics, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      // Cache for 5 minutes at the edge; calendar apps poll on their own
      // schedule (Google: hours, Apple: configurable) so this is plenty.
      "Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
