import { NextRequest, NextResponse } from "next/server";
import { syncCalendar } from "@/lib/calendar-sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Google Calendar push notification receiver.
 * Google POSTs an empty body and signals state via headers.
 * We acknowledge fast and trigger an incremental sync.
 */
export async function POST(req: NextRequest) {
  const channelToken = req.headers.get("x-goog-channel-token");
  if (process.env.GOOGLE_WEBHOOK_TOKEN && channelToken !== process.env.GOOGLE_WEBHOOK_TOKEN) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const resourceState = req.headers.get("x-goog-resource-state");
  if (resourceState === "sync") {
    // Initial handshake — nothing to do.
    return NextResponse.json({ ok: true });
  }

  // Fire and forget. Google retries on non-2xx, so we ack first.
  syncCalendar().catch((e) => console.error("[webhook sync]", e));
  return NextResponse.json({ ok: true });
}
