import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireCapability, isAdminEmail } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLES } from "@/lib/roles";

export const runtime = "nodejs";

const bodySchema = z.object({
  role: z.enum(ROLES),
});

export async function PATCH(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const session = await requireCapability("manageRoles");
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await ctx.params;
  const body = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid role." }, { status: 422 });
  }
  const { role } = parsed.data;

  const target = await db.user.findUnique({ where: { id } });
  if (!target) return NextResponse.json({ error: "User not found." }, { status: 404 });

  // Safety: don't allow demoting yourself (lockout risk).
  if (target.id === session.user.id && role !== "ADMIN") {
    return NextResponse.json(
      { error: "You can't demote yourself. Ask another admin." },
      { status: 400 }
    );
  }

  // Safety: don't waste effort demoting someone on the env allowlist — they'll
  // be auto-promoted to ADMIN on their next sign-in.
  if (isAdminEmail(target.email) && role !== "ADMIN") {
    return NextResponse.json(
      {
        error:
          "This account is on the ADMIN_EMAILS allowlist and will re-promote on next sign-in. Remove them from the env var first.",
      },
      { status: 400 }
    );
  }

  await db.user.update({ where: { id }, data: { role } });
  return NextResponse.json({ ok: true });
}
