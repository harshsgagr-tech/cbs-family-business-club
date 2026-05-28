import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { buildIcs } from "@/lib/ics";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ slug: string }> }
) {
  const { slug } = await ctx.params;
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) return new NextResponse("Not found", { status: 404 });

  const ics = buildIcs({
    uid: event.id,
    title: event.title,
    description: event.description,
    location: event.location,
    url: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/events/${event.slug}`,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
  });

  return new NextResponse(ics, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slug}.ics"`,
      "Cache-Control": "public, max-age=300, s-maxage=300",
    },
  });
}
