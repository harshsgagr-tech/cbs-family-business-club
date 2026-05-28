import { NextRequest, NextResponse } from "next/server";
import { requireCapability } from "@/lib/auth";
import { syncCalendar } from "@/lib/calendar-sync";
import { isClubGoogleCalendarConfigured } from "@/lib/calendar-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isCronAuthorized(req: NextRequest) {
  const cron = req.headers.get("x-vercel-cron");
  if (cron) return true;
  const auth = req.headers.get("authorization");
  const secret = process.env.CRON_SECRET;
  if (secret && auth === `Bearer ${secret}`) return true;
  return false;
}

async function runSync() {
  const report = await syncCalendar();
  return NextResponse.json({ ok: true, report });
}

export async function GET(req: NextRequest) {
  if (!isCronAuthorized(req)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  try {
    return await runSync();
  } catch (err) {
    console.error("[calendar/sync]", err);
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "sync failed" },
      { status: 500 }
    );
  }
}

/** Manual sync from the admin dashboard. */
export async function POST() {
  const session = await requireCapability("viewAdmin");
  if (!session) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  if (!isClubGoogleCalendarConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Google Calendar sync is not configured. Set GOOGLE_CALENDAR_ID and GOOGLE_SERVICE_ACCOUNT_JSON.",
      },
      { status: 400 }
    );
  }
  try {
    return await runSync();
  } catch (err) {
    console.error("[calendar/sync]", err);
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "sync failed" },
      { status: 500 }
    );
  }
}
