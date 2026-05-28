import Link from "next/link";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { can, normalizeRole } from "@/lib/roles";
import { CategoryMark } from "@/components/events/category-mark";
import { Button } from "@/components/ui/button";
import { fmtDate, fmtTime } from "@/lib/format";
import { ExternalLink, Plus } from "lucide-react";
import { EventCancelButton } from "@/components/admin/event-cancel-button";
import { EventEditLink } from "@/components/admin/event-edit-link";

export const dynamic = "force-dynamic";

export default async function AdminEventsPage() {
  const session = await auth();
  const role = normalizeRole(session?.user?.role);

  const events = await db.event.findMany({
    where: { status: { in: ["APPROVED", "PENDING", "CANCELLED"] } },
    orderBy: { startsAt: "desc" },
    take: 100,
  });

  return (
    <div className="container-editorial py-12 md:py-16">
      <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="eyebrow">Catalog</p>
          <h1 className="mt-3 font-serif text-display-lg tracking-tight">Events.</h1>
          <p className="mt-3 max-w-xl text-[15px] text-muted-foreground">
            Synced from Google Calendar, from approved submissions, and from anything you create here.
          </p>
        </div>
        {can(role, "createEvent") && (
          <Button asChild variant="accent">
            <Link href="/admin/events/new">
              <Plus className="h-4 w-4" />
              Create event
            </Link>
          </Button>
        )}
      </div>

      <div className="mt-10 divide-y divide-foreground/10">
        {events.map((e) => (
          <div key={e.id} className="grid grid-cols-12 items-baseline gap-x-6 py-5">
            <div className="col-span-12 md:col-span-2">
              <p className="font-serif text-lg">{fmtDate(e.startsAt, "MMM d, yyyy")}</p>
              <p className="text-[12px] text-muted-foreground">{fmtTime(e.startsAt)}</p>
            </div>
            <div className="col-span-12 md:col-span-7">
              <CategoryMark category={e.category} />
              <h3 className="mt-1 font-serif text-xl tracking-tight">
                <Link href={`/events/${e.slug}`} className="link-underline">
                  {e.title}
                </Link>
              </h3>
              <p className="text-[12px] text-muted-foreground">
                {e.source} · {e.status} · {e.isVirtual ? "Virtual" : e.location ?? "—"}
              </p>
            </div>
            <div className="col-span-12 flex flex-wrap items-center justify-end gap-3 md:col-span-3">
              {e.googleHtmlLink && (
                <a
                  href={e.googleHtmlLink}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
                >
                  Google <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {e.status !== "CANCELLED" && can(role, "editEvent") && (
                <EventEditLink eventId={e.id} />
              )}
              {can(role, "deleteEvent") && e.status !== "CANCELLED" && (
                <EventCancelButton eventId={e.id} title={e.title} />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
