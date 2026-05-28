import { NextRequest, NextResponse } from "next/server";
import { streamText, convertToModelMessages, stepCountIs, type UIMessage } from "ai";
import { openai } from "@ai-sdk/openai";
import { requireCapability } from "@/lib/auth";
import { buildChatTools } from "@/lib/chat-tools";
import { normalizeRole, ROLE_META } from "@/lib/roles";

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = process.env.OPENAI_MODEL ?? "gpt-4o-mini";

export async function POST(req: NextRequest) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      { error: "Chat is not configured. Set OPENAI_API_KEY in your environment." },
      { status: 503 }
    );
  }

  const session = await requireCapability("viewAdmin");
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  let body: { messages?: UIMessage[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  const messages = body.messages ?? [];

  const role = normalizeRole(session.user.role);
  const userEmail = session.user.email ?? "(unknown)";

  const system = `You are the operations co-pilot for the Family Business Club at Columbia Business School. You help the club's editors and admins manage events through structured tool calls.

You are speaking to: ${userEmail} — role: ${ROLE_META[role].label}.

Style:
- Be concise, editorial, and direct. The user is a busy MBA student or board member.
- Confirm what you did in one or two sentences. Avoid filler.
- When listing events, format dates in the club's timezone (America/New_York unless told otherwise).
- When the user asks about "today", "next week", etc., call getCurrentTime FIRST so you anchor relative times correctly.
- When creating an event, infer category from context (Panel / Mixer / Trek / Social / Workshop / Speaker / Alumni). If genuinely ambiguous, ask one short clarifying question.
- Default event duration is 90 minutes if the user doesn't specify an end time.
- Default location: "Columbia Business School" if they don't say. Mark virtual events with isVirtual=true and ask for the meeting URL.

Safety:
- For cancellations and rejections, briefly restate what you're about to do before calling the tool. If multiple events could match, ask which one.
- Never make up event details. If a field is unknown, leave it out or ask.
- If a tool returns ok:false, surface the exact reason to the user.

Capabilities available to ${ROLE_META[role].label}s: ${Object.keys(buildChatTools({ user: { id: session.user.id, email: userEmail, role } })).join(", ")}.`;

  const tools = buildChatTools({
    user: {
      id: session.user.id,
      email: session.user.email ?? null,
      role: session.user.role,
    },
  });

  const result = streamText({
    model: openai(MODEL),
    system,
    messages: await convertToModelMessages(messages),
    tools,
    // Allow the model to call multiple tools per turn (e.g. getCurrentTime → createEvent).
    stopWhen: stepCountIs(6),
  });

  return result.toUIMessageStreamResponse();
}
