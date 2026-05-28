import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, ArrowUpRight, ExternalLink, MessageSquare, Plus, Users } from "lucide-react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { can, normalizeRole, ROLE_META } from "@/lib/roles";
import { Button } from "@/components/ui/button";
import { fmtDate, fmtUntil } from "@/lib/format";
import { groupBy } from "@/lib/group-by";
import { ViewSwitcher } from "@/components/events/view-switcher";
import { EventListRow } from "@/components/events/event-list-row";
import { MonthGrid } from "@/components/events/month-grid";
import { WeekGrid } from "@/components/events/week-grid";
import { CalendarConnectPanel } from "@/components/admin/calendar-connect-panel";
import { isClubGoogleCalendarConfigured } from "@/lib/calendar-config";

export const dynamic = "force-dynamic";

type SearchParams = { view?: string };

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const view = (sp.view ?? "month") as "list" | "month" | "week";

  const session = await auth();
  const role = normalizeRole(session?.user?.role);

  const [pending, upcoming, syncState, events] = await Promise.all([
    can(role, "approveSubmissions")
      ? db.submission.findMany({
          where: { status: "PENDING" },
          orderBy: { createdAt: "desc" },
          take: 5,
        })
      : Promise.resolve([] as Awaited<ReturnType<typeof db.submission.findMany>>),
    db.event.count({ where: { status: "APPROVED", startsAt: { gte: new Date() } } }),
    db.syncState.findFirst(),
    db.event.findMany({
      where: {
        status: "APPROVED",
        endsAt: { gte: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7) },
      },
      orderBy: { startsAt: "asc" },
      take: 200,
    }),
  ]);
  const pendingCount = can(role, "approveSubmissions")
    ? await db.submission.count({ where: { status: "PENDING" } })
    : 0;

  const lastSyncLabel = syncState?.updatedAt ? fmtUntil(syncState.updatedAt) : "never";
  const clubSyncConfigured = isClubGoogleCalendarConfigured();

  return (
    <div className="container-editorial py-12 md:py-16">
      <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="eyebrow">Board console · {ROLE_META[role].label}</p>
          <h1 className="mt-3 font-serif text-display-lg tracking-tight">Dashboard.</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline">
            <Link href="/admin/chat">
              <MessageSquare className="h-4 w-4" />
              Chat
            </Link>
          </Button>
          {can(role, "createEvent") && (
            <Button asChild variant="accent">
              <Link href="/admin/events/new">
                <Plus className="h-4 w-4" />
                Create event
              </Link>
            </Button>
          )}
        </div>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {can(role, "approveSubmissions") && (
          <Stat label="Pending submissions" value={pendingCount} href="/admin/submissions" />
        )}
        <Stat label="Upcoming events" value={upcoming} href="/admin/events" />
        <Stat label="Last calendar sync" value={lastSyncLabel} href="#calendar-connect" />
      </div>

      <section id="calendar" className="mt-16 scroll-mt-24">
        <div className="flex flex-col gap-4 border-b border-foreground/10 pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow text-accent">Calendar</p>
            <h2 className="mt-2 font-serif text-2xl tracking-tight">Club schedule.</h2>
            <p className="mt-2 max-w-xl text-[14px] text-muted-foreground">
              Same views as the public site — list, month, and week. Click an event to open its page.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Suspense fallback={<div className="h-10 w-48" />}>
              <ViewSwitcher value={view} />
            </Suspense>
            <Button asChild variant="ghost" size="sm">
              <Link href="/events" target="_blank" rel="noopener">
                Public site
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="mt-8">
          {events.length === 0 ? (
            <p className="border border-dashed border-foreground/15 px-6 py-16 text-center font-serif italic text-muted-foreground">
              No upcoming events yet.{" "}
              {can(role, "createEvent") ? (
                <Link href="/admin/events/new" className="link-underline text-foreground not-italic">
                  Create one
                </Link>
              ) : (
                "Check back soon."
              )}
            </p>
          ) : view === "month" ? (
            <MonthGrid
              events={events.map((e) => ({
                id: e.id,
                slug: e.slug,
                title: e.title,
                startsAt: e.startsAt,
                category: e.category,
              }))}
            />
          ) : view === "week" ? (
            <WeekGrid
              events={events.map((e) => ({
                id: e.id,
                slug: e.slug,
                title: e.title,
                startsAt: e.startsAt,
                endsAt: e.endsAt,
                category: e.category,
                location: e.location,
                isVirtual: e.isVirtual,
              }))}
            />
          ) : (
            <AdminListView events={events} />
          )}
        </div>
      </section>

      <section id="calendar-connect" className="mt-12 scroll-mt-24">
        <CalendarConnectPanel
          clubSyncConfigured={clubSyncConfigured}
          lastSyncLabel={lastSyncLabel}
          showClubSync={can(role, "approveSubmissions")}
        />
      </section>

      {can(role, "approveSubmissions") && (
        <section className="mt-16">
          <div className="flex items-end justify-between">
            <h2 className="font-serif text-2xl tracking-tight">Recent submissions</h2>
            <Link
              href="/admin/submissions"
              className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
              Open queue <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {pending.length === 0 ? (
            <p className="mt-6 border border-dashed border-foreground/15 px-6 py-12 text-center font-serif italic text-muted-foreground">
              Nothing waiting. Inbox zero.
            </p>
          ) : (
            <div className="mt-4">
              {pending.map((s) => (
                <Link
                  key={s.id}
                  href={`/admin/submissions#s-${s.id}`}
                  className="block border-b border-foreground/10 py-5"
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <div>
                      <p className="font-serif text-lg tracking-tight">{s.title}</p>
                      <p className="mt-1 text-[13px] text-muted-foreground">
                        {s.submitterName} · {s.submitterEmail} · proposes{" "}
                        {fmtDate(s.proposedStart, "MMM d")}
                      </p>
                    </div>
                    <p className="text-[12px] text-muted-foreground">{fmtUntil(s.createdAt)}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {!can(role, "approveSubmissions") && (
        <section className="mt-16 border border-dashed border-foreground/15 px-6 py-10">
          <p className="font-serif text-xl italic">
            You're an <span className="text-accent">Editor</span> — post anything you want directly to
            the calendar from <Link href="/admin/events/new" className="link-underline">New event</Link>.
          </p>
          <p className="mt-3 text-[13px] text-muted-foreground">
            Approving member submissions and managing roles is reserved for Admins.
          </p>
        </section>
      )}

      <section className="mt-20">
        <p className="eyebrow">Quick actions</p>
        <h2 className="mt-3 font-serif text-2xl tracking-tight">Get something done.</h2>
        <div className="mt-6 grid gap-px bg-foreground/10 md:grid-cols-3">
          {can(role, "createEvent") && (
            <ActionTile
              href="/admin/events/new"
              eyebrow="Calendar"
              title="Add an event"
              body="Publish a new event directly. Bypasses the submission queue."
              icon={<Plus className="h-5 w-5" />}
            />
          )}
          <ActionTile
            href="/admin/chat"
            eyebrow="Co-pilot"
            title="Just tell the AI"
            body="“Create a panel next Tuesday at 6pm at Uris.” It'll do it."
            icon={<MessageSquare className="h-5 w-5" />}
          />
          {can(role, "manageRoles") && (
            <ActionTile
              href="/admin/users"
              eyebrow="Access"
              title="Assign roles"
              body="Promote board members to Editor so they can post events."
              icon={<Users className="h-5 w-5" />}
            />
          )}
        </div>
      </section>
    </div>
  );
}

function AdminListView({ events }: { events: Awaited<ReturnType<typeof db.event.findMany>> }) {
  const groups = groupBy(events, (e) => fmtDate(e.startsAt, "MMMM yyyy"));
  return (
    <div>
      {[...groups.entries()].map(([month, items]) => (
        <section key={month} className="mb-10">
          <p className="mb-3 font-serif text-sm italic text-muted-foreground">{month}</p>
          <div>
            {items.map((e) => (
              <EventListRow key={e.id} event={e} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function ActionTile({
  href,
  eyebrow,
  title,
  body,
  icon,
}: {
  href: string;
  eyebrow: string;
  title: string;
  body: string;
  icon: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col gap-3 bg-background p-6 transition-colors hover:bg-foreground hover:text-background"
    >
      <div className="flex items-center justify-between">
        <span className="eyebrow text-muted-foreground group-hover:text-background/70">{eyebrow}</span>
        <span className="text-muted-foreground transition-colors group-hover:text-background">
          {icon}
        </span>
      </div>
      <h3 className="font-serif text-xl leading-tight tracking-tight">{title}</h3>
      <p className="text-[14px] leading-relaxed text-muted-foreground group-hover:text-background/80">
        {body}
      </p>
      <span className="mt-2 inline-flex items-center gap-1 text-[12px] uppercase tracking-[0.16em] text-muted-foreground group-hover:text-background/80">
        Open <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

function Stat({ label, value, href }: { label: string; value: number | string; href?: string }) {
  const body = (
    <div className="border-t border-foreground/15 pt-5">
      <p className="eyebrow">{label}</p>
      <p className="mt-3 font-serif text-[44px] leading-none tracking-tight">{value}</p>
    </div>
  );
  return href ? (
    <Link href={href} className="group block transition-colors hover:border-foreground">
      {body}
    </Link>
  ) : (
    body
  );
}
