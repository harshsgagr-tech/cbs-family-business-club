import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { db } from "@/lib/db";
import { submissionSchema } from "@/lib/validation";
import { memoryRateLimit, submissionsPerWeek } from "@/lib/rate-limit";

export const runtime = "nodejs";

const MAX_PER_WEEK = 3;

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "unknown";

  // Coarse IP throttling — 8 submissions per IP per 24h.
  const rl = memoryRateLimit(`submit:${ip}`, 8, 1000 * 60 * 60 * 24);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many submissions from this network. Try again later." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = submissionSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".") || "root";
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return NextResponse.json({ error: "Validation failed.", fieldErrors }, { status: 422 });
  }

  const input = parsed.data;

  // Per-email weekly cap.
  const count = await submissionsPerWeek(input.submitterEmail);
  if (count >= MAX_PER_WEEK) {
    return NextResponse.json(
      { error: `You've hit the ${MAX_PER_WEEK}-per-week limit for submissions from this email.` },
      { status: 429 }
    );
  }

  const ipHash = crypto.createHash("sha256").update(ip + (process.env.NEXTAUTH_SECRET ?? "salt")).digest("hex").slice(0, 32);

  const submission = await db.submission.create({
    data: {
      title: input.title,
      description: input.description,
      category: input.category,
      proposedStart: input.proposedStart,
      proposedEnd: input.proposedEnd,
      timezone: input.timezone,
      location: input.location || null,
      isVirtual: input.isVirtual,
      meetingUrl: input.meetingUrl || null,
      coverImage: input.coverImage || null,
      speakerNotes: input.speakerNotes || null,
      submitterName: input.submitterName,
      submitterEmail: input.submitterEmail,
      ipHash,
      status: "PENDING",
    },
  });

  // TODO(pass 2): send confirmation email to submitter + Slack/email alert to admins.

  return NextResponse.json({ ok: true, id: submission.id }, { status: 201 });
}
