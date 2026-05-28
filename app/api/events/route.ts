import { NextRequest, NextResponse } from "next/server";
import { requireCapability } from "@/lib/auth";
import { db } from "@/lib/db";
import { eventCreateSchema } from "@/lib/validation";
import { slugify, uniqueSlug } from "@/lib/slug";
import { writeEvent } from "@/lib/google-calendar";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const session = await requireCapability("createEvent");
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = eventCreateSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".") || "root";
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return NextResponse.json({ error: "Validation failed.", fieldErrors }, { status: 422 });
  }
  const input = parsed.data;

  const taken = new Set(
    (await db.event.findMany({ select: { slug: true } })).map((e) => e.slug)
  );
  const slug = uniqueSlug(slugify(input.title), taken);

  // Push to Google Calendar (stub until write-back path is wired).
  let googleEventId: string | undefined;
  let stubbed = true;
  try {
    const written = await writeEvent({
      title: input.title,
      description: input.description || undefined,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      timezone: input.timezone,
      location: input.location || undefined,
      meetingUrl: input.meetingUrl || undefined,
    });
    googleEventId = written.googleEventId;
    stubbed = written.stubbed;
  } catch (err) {
    console.error("[events] writeEvent failed", err);
    return NextResponse.json(
      { error: "Couldn't write to Google Calendar. Event was not created." },
      { status: 502 }
    );
  }

  const event = await db.event.create({
    data: {
      slug,
      title: input.title,
      description: input.description || null,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      timezone: input.timezone,
      location: input.location || null,
      isVirtual: input.isVirtual,
      meetingUrl: input.meetingUrl || null,
      category: input.category,
      coverImage: input.coverImage || null,
      capacity: input.capacity ?? null,
      status: "APPROVED",
      source: stubbed ? "admin" : "google",
      googleEventId,
      submittedById: session.user.id,
    },
  });

  return NextResponse.json({ ok: true, slug: event.slug, stubbed }, { status: 201 });
}
