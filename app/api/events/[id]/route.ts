import { NextRequest, NextResponse } from "next/server";
import { requireCapability } from "@/lib/auth";
import { updateEventRecord } from "@/lib/event-update";
import { eventCreateSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireCapability("editEvent");
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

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

  try {
    const result = await updateEventRecord(id, parsed.data);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 404 });
    }
    return NextResponse.json({
      ok: true,
      slug: result.slug,
      googleUpdated: result.googleUpdated,
      googleStubbed: result.googleStubbed,
      message: result.googleStubbed
        ? "Saved on the site. Google Calendar update needs GOOGLE_WRITE_MODE=service-account."
        : result.googleUpdated
          ? "Saved and updated on Google Calendar."
          : "Saved.",
    });
  } catch (err) {
    console.error("[events/PATCH]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed" },
      { status: 502 }
    );
  }
}
