import { redirect } from "next/navigation";
import Image from "next/image";
import { requireCapability, isAdminEmail } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLES, ROLE_META, normalizeRole, type Role } from "@/lib/roles";
import { RoleSelect } from "@/components/admin/role-select";
import { fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const session = await requireCapability("manageRoles");
  if (!session) redirect("/no-access");

  const users = await db.user.findMany({
    orderBy: [{ role: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      email: true,
      name: true,
      image: true,
      role: true,
      createdAt: true,
    },
  });

  const byRole = new Map<Role, number>();
  for (const r of ROLES) byRole.set(r, 0);
  for (const u of users) {
    const r = normalizeRole(u.role);
    byRole.set(r, (byRole.get(r) ?? 0) + 1);
  }

  return (
    <div className="container-editorial py-12 md:py-16">
      <p className="eyebrow">Access</p>
      <h1 className="mt-3 font-serif text-display-lg tracking-tight">People & roles.</h1>
      <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
        Every signed-in account that's touched the site appears here. New sign-ins default to{" "}
        <span className="text-foreground">Viewer</span>. Promote board members and event chairs to{" "}
        <span className="text-foreground">Editor</span> so they can post events directly without the
        approval queue.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {ROLES.slice()
          .reverse()
          .map((r) => (
            <div key={r} className="border-t border-foreground/15 pt-5">
              <p className="eyebrow">{ROLE_META[r].label}</p>
              <p className="mt-2 font-serif text-[44px] leading-none tracking-tight">{byRole.get(r) ?? 0}</p>
              <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
                {ROLE_META[r].description}
              </p>
            </div>
          ))}
      </div>

      <section className="mt-16">
        <h2 className="font-serif text-2xl tracking-tight">Everyone signed in</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Promote with care. Editors can publish to the calendar immediately.
        </p>

        {users.length === 0 ? (
          <div className="mt-8 border border-dashed border-foreground/15 px-6 py-16 text-center">
            <p className="font-serif italic text-muted-foreground">
              No one has signed in yet. Share the URL and ask board members to sign in once at{" "}
              <span className="text-foreground">/sign-in</span>.
            </p>
          </div>
        ) : (
          <ul className="mt-6 divide-y divide-foreground/10 border-y border-foreground/10">
            {users.map((u) => {
              const role = normalizeRole(u.role);
              const isSelf = u.id === session.user.id;
              const isAllowlisted = isAdminEmail(u.email);
              const lockedReason = isSelf
                ? "That's you — sign in as another admin to change."
                : isAllowlisted
                  ? "On ADMIN_EMAILS allowlist."
                  : undefined;
              return (
                <li key={u.id} className="flex items-center gap-4 py-4">
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-muted">
                    {u.image ? (
                      <Image src={u.image} alt="" fill className="object-cover" sizes="40px" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center font-serif text-base text-muted-foreground">
                        {(u.name ?? u.email).slice(0, 1).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-serif text-base leading-tight">
                      {u.name ?? u.email}
                    </p>
                    <p className="truncate text-[12px] text-muted-foreground">
                      {u.email} · joined {fmtDate(u.createdAt, "MMM d, yyyy")}
                    </p>
                  </div>
                  <RoleSelect
                    userId={u.id}
                    current={role}
                    disabled={isSelf || isAllowlisted}
                    disabledReason={lockedReason}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
