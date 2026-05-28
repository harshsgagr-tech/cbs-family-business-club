import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { requireCapability } from "@/lib/auth";
import { can, normalizeRole, ROLE_META } from "@/lib/roles";
import { ChatPanel } from "@/components/admin/chat-panel";
import { buildChatTools } from "@/lib/chat-tools";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Chat",
  robots: { index: false },
};

export default async function ChatPage() {
  const session = await requireCapability("viewAdmin");
  if (!session) redirect("/no-access");

  const role = normalizeRole(session.user.role);
  const configured = Boolean(process.env.OPENAI_API_KEY);

  const tools = buildChatTools({
    user: { id: session.user.id, email: session.user.email ?? null, role: session.user.role },
  });

  // Tailor prompts to what this role can actually do.
  const prompts: string[] = [];
  prompts.push("What's on the calendar next week?");
  if (can(role, "createEvent")) {
    prompts.push("Create a panel next Tuesday from 6 to 7:30pm at Uris Hall 301 on succession at scale.");
    prompts.push("Cancel the Milan trek and tell me why.");
  }
  if (can(role, "approveSubmissions")) {
    prompts.push("Show me pending submissions and approve the most recent one.");
  }
  if (can(role, "manageRoles")) {
    prompts.push("Make sara@gsb.columbia.edu an editor.");
  }

  return (
    <div className="container-editorial py-12 md:py-16">
      <p className="eyebrow">Co-pilot · {ROLE_META[role].label}</p>
      <h1 className="mt-3 font-serif text-display-lg tracking-tight">Chat.</h1>
      <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
        Talk to the calendar the way you'd brief a board member. Everything you ask routes through the
        same permission gates as the rest of the dashboard.
      </p>

      <div className="mt-10">
        <ChatPanel
          configured={configured}
          suggestedPrompts={prompts}
          capabilities={Object.keys(tools)}
        />
      </div>
    </div>
  );
}
