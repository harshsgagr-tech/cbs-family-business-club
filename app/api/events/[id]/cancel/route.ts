import { NextRequest, NextResponse } from "next/server";
import { requireCapability } from "@/lib/auth";
import { cancelEventRecord } from "@/lib/event-cancel";
import { z } from "zod";

export const runtime = "nodejs";

const bodySchema = z.object({
  reason: z.string().max(500).optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireCapability("deleteEvent");
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  let reason: string | undefined;
  try {
    const json = await req.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(json);
    if (parsed.success) reason = parsed.data.reason;
  } catch {
    // empty body is fine
  }

  try {
    const result = await cancelEventRecord(id, { reason });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 404 });
    }
    return NextResponse.json({
      ok: true,
      slug: result.slug,
      title: result.title,
      alreadyCancelled: result.alreadyCancelled,
      googleDeleted: result.googleDeleted,
      googleStubbed: result.googleStubbed,
      message: result.googleStubbed
        ? "Removed from the site. Google Calendar delete needs GOOGLE_WRITE_MODE=service-account."
        : result.googleDeleted
          ? "Removed from the site and Google Calendar."
          : "Removed from the site.",
    });
  } catch (err) {
    console.error("[events/cancel]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Cancel failed" },
      { status: 502 }
    );
  }
}
