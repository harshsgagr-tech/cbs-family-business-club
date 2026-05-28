import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireCapability } from "@/lib/auth";
import { db } from "@/lib/db";
import { slugify, uniqueSlug } from "@/lib/slug";
import { writeEvent } from "@/lib/google-calendar";

export const runtime = "nodejs";

const decisionSchema = z.object({
  decision: z.enum(["approve", "reject", "changes"]),
  reviewerNotes: z.string().trim().max(2000).optional(),
});

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const session = await requireCapability("approveSubmissions");
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await ctx.params;
  const body = await req.json().catch(() => null);
  const parsed = decisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 422 });
  }
  const { decision, reviewerNotes } = parsed.data;

  const submission = await db.submission.findUnique({ where: { id } });
  if (!submission) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (submission.status !== "PENDING") {
    return NextResponse.json({ error: "Already decided" }, { status: 409 });
  }

  if (decision === "reject" || decision === "changes") {
    const updated = await db.submission.update({
      where: { id },
      data: {
        status: decision === "reject" ? "REJECTED" : "CHANGES_REQUESTED",
        reviewerNotes: reviewerNotes ?? null,
        reviewedAt: new Date(),
        reviewedById: session.user.id,
      },
    });
    // TODO(pass 2): email submitter with reviewer notes.
    return NextResponse.json({ ok: true, submission: updated });
  }

  // Approve → push to Google Calendar (stub), then publish.
  let googleEventId: string | undefined;
  let stubbed = false;
  try {
    const written = await writeEvent({
      title: submission.title,
      description: submission.description,
      startsAt: submission.proposedStart,
      endsAt: submission.proposedEnd,
      timezone: submission.timezone,
      location: submission.location ?? undefined,
      meetingUrl: submission.meetingUrl ?? undefined,
    });
    googleEventId = written.googleEventId;
    stubbed = written.stubbed;
  } catch (err) {
    console.error("[decision] write to Google failed", err);
    return NextResponse.json(
      { error: "Failed to write event to Google Calendar. Submission left pending." },
      { status: 502 }
    );
  }

  const taken = new Set(
    (await db.event.findMany({ select: { slug: true } })).map((e) => e.slug)
  );
  const slug = uniqueSlug(slugify(submission.title), taken);

  const event = await db.event.create({
    data: {
      slug,
      title: submission.title,
      description: submission.description,
      startsAt: submission.proposedStart,
      endsAt: submission.proposedEnd,
      timezone: submission.timezone,
      location: submission.location ?? null,
      isVirtual: submission.isVirtual,
      meetingUrl: submission.meetingUrl ?? null,
      category: submission.category,
      coverImage: submission.coverImage ?? null,
      status: "APPROVED",
      source: stubbed ? "submission" : "google",
      googleEventId,
      submittedById: submission.submitterId ?? null,
    },
  });

  await db.submission.update({
    where: { id },
    data: {
      status: "APPROVED",
      reviewerNotes: reviewerNotes ?? null,
      reviewedAt: new Date(),
      reviewedById: session.user.id,
      publishedEventId: event.id,
    },
  });

  // TODO(pass 2): email submitter "approved", attach event link.

  return NextResponse.json({ ok: true, eventId: event.id, slug: event.slug, stubbed });
}
