import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, MapPin } from "lucide-react";
import { AddToCalendar } from "@/components/events/add-to-calendar";
import { CategoryMark } from "@/components/events/category-mark";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { can, normalizeRole } from "@/lib/roles";
import { EventCancelButton } from "@/components/admin/event-cancel-button";
import { EventEditLink } from "@/components/admin/event-edit-link";
import { CATEGORY_META, categoryFromString } from "@/lib/categories";
import { fmtDateLong, fmtRange, fmtRelativeDay, fmtTime } from "@/lib/format";
import { googleCalDeepLink, outlookDeepLink } from "@/lib/ics";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) return {};
  return {
    title: event.title,
    description: event.description?.slice(0, 200) ?? undefined,
    openGraph: {
      title: event.title,
      description: event.description?.slice(0, 200) ?? undefined,
      images: [`/api/og/event/${slug}`],
    },
  };
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await db.event.findUnique({
    where: { slug },
    include: {
      speakers: { include: { speaker: true }, orderBy: { order: "asc" } },
      resources: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!event || event.status === "CANCELLED") notFound();

  const session = await auth();
  const role = normalizeRole(session?.user?.role);
  const canDelete = can(role, "deleteEvent");
  const canEdit = can(role, "editEvent");

  const isPast = event.endsAt.getTime() < Date.now();
  const meta = CATEGORY_META[categoryFromString(event.category)];

  const ldJson = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.description ?? undefined,
    startDate: event.startsAt.toISOString(),
    endDate: event.endsAt.toISOString(),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: event.isVirtual
      ? "https://schema.org/OnlineEventAttendanceMode"
      : "https://schema.org/OfflineEventAttendanceMode",
    location: event.isVirtual
      ? { "@type": "VirtualLocation", url: event.meetingUrl ?? undefined }
      : { "@type": "Place", name: event.location ?? "Columbia Business School", address: event.location ?? "New York, NY" },
    organizer: { "@type": "Organization", name: "CBS Family Business Club", url: process.env.NEXT_PUBLIC_SITE_URL },
  };

  return (
    <article className="pb-32">
      <div className="container-editorial pt-10 md:pt-14">
        <Link
          href="/events"
          className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> All events
        </Link>
      </div>

      <header className="container-editorial mt-8 border-b border-foreground/10 pb-12">
        <div className="grid items-end gap-10 md:grid-cols-12">
          <div className="md:col-span-8">
            <CategoryMark category={event.category} />
            <h1 className="mt-5 font-serif text-display-xl tracking-tight text-balance text-foreground">
              {event.title}
            </h1>
            <p className="mt-6 max-w-xl text-[16px] leading-relaxed text-muted-foreground">
              {isPast ? "Took place " : "Happening "}
              <span className="text-foreground">{fmtRelativeDay(event.startsAt)}</span>
              {" · "}
              {fmtTime(event.startsAt)}
            </p>
          </div>
          <aside className="md:col-span-4">
            <dl className="space-y-5 border-t border-foreground/15 pt-6 text-sm md:border-l md:border-t-0 md:pl-8 md:pt-0">
              <div>
                <dt className="eyebrow">When</dt>
                <dd className="mt-2 font-serif text-lg leading-tight">{fmtDateLong(event.startsAt)}</dd>
                <dd className="mt-1 text-muted-foreground">{fmtRange(event.startsAt, event.endsAt)}</dd>
              </div>
              <div>
                <dt className="eyebrow">Where</dt>
                <dd className="mt-2 inline-flex items-start gap-1.5 font-serif text-lg leading-tight">
                  <MapPin className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
                  {event.isVirtual ? "Virtual" : event.location ?? "Location TBA"}
                </dd>
                {event.meetingUrl && (
                  <dd className="mt-2">
                    <a
                      href={event.meetingUrl}
                      target="_blank"
                      rel="noopener"
                      className="inline-flex items-center gap-1 text-sm text-accent hover:underline"
                    >
                      Join link <ExternalLink className="h-3 w-3" />
                    </a>
                  </dd>
                )}
              </div>
              <div>
                <dt className="eyebrow">Category</dt>
                <dd className="mt-2 font-serif text-lg leading-tight">{meta.label}</dd>
              </div>
            </dl>
          </aside>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          {!isPast && (
            <Button variant="accent" size="md" disabled>
              RSVP — coming in pass 2
            </Button>
          )}
          <AddToCalendar
            slug={event.slug}
            googleUrl={googleCalDeepLink({
              title: event.title,
              description: event.description,
              location: event.location,
              startsAt: event.startsAt,
              endsAt: event.endsAt,
            })}
            outlookUrl={outlookDeepLink({
              title: event.title,
              description: event.description,
              location: event.location,
              startsAt: event.startsAt,
              endsAt: event.endsAt,
            })}
          />
          {event.googleHtmlLink && (
            <a
              href={event.googleHtmlLink}
              target="_blank"
              rel="noopener"
              className="inline-flex h-11 items-center gap-1.5 px-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Open in Google <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          {canEdit && <EventEditLink eventId={event.id} />}
          {canDelete && <EventCancelButton eventId={event.id} title={event.title} />}
        </div>
      </header>

      <div className="container-editorial mt-12 grid gap-12 md:grid-cols-12">
        <section className="md:col-span-8">
          {event.description ? (
            <div className="prose-editorial">
              <p className="drop-cap font-serif text-[19px] leading-[1.7] text-foreground/90">
                {event.description}
              </p>
            </div>
          ) : (
            <p className="font-serif italic text-muted-foreground">
              No long description yet.
            </p>
          )}
        </section>

        <aside className="md:col-span-4">
          <SidebarBlock title="Speakers">
            {event.speakers.length === 0 ? (
              <p className="text-sm italic text-muted-foreground">
                Speaker lineup coming soon.
              </p>
            ) : (
              <ul className="space-y-4">
                {event.speakers.map((s) => (
                  <li key={s.speakerId} className="border-t border-foreground/10 pt-4 first:border-t-0 first:pt-0">
                    <p className="font-serif text-base">{s.speaker.name}</p>
                    {(s.speaker.title || s.speaker.company) && (
                      <p className="mt-1 text-sm text-muted-foreground">
                        {[s.speaker.title, s.speaker.company].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </SidebarBlock>

          {event.resources.length > 0 && (
            <SidebarBlock title="Resources" className="mt-10">
              <ul className="space-y-3">
                {event.resources.map((r) => (
                  <li key={r.id}>
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener"
                      className="link-underline inline-flex items-center gap-1.5 text-sm"
                    >
                      {r.title} <ExternalLink className="h-3 w-3" />
                    </a>
                  </li>
                ))}
              </ul>
            </SidebarBlock>
          )}
        </aside>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ldJson) }}
      />
    </article>
  );
}

function SidebarBlock({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="eyebrow mb-4 border-t border-foreground/15 pt-4">{title}</p>
      {children}
    </div>
  );
}
