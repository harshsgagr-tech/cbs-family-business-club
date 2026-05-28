import { Suspense } from "react";
import { FilterBar } from "@/components/events/filter-bar";
import { ViewSwitcher } from "@/components/events/view-switcher";
import { EventListRow } from "@/components/events/event-list-row";
import { MonthGrid } from "@/components/events/month-grid";
import { WeekGrid } from "@/components/events/week-grid";
import { SubscribeButton } from "@/components/events/subscribe-button";
import { db } from "@/lib/db";
import { EVENT_CATEGORIES } from "@/lib/categories";
import { fmtDate } from "@/lib/format";
import { groupBy } from "@/lib/group-by";
import { subscribeLinks } from "@/lib/ics";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type SearchParams = {
  view?: string;
  cats?: string;
  q?: string;
};

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const view = (sp.view ?? "list") as "list" | "month" | "week";
  const cats = (sp.cats ?? "")
    .split(",")
    .filter((c) => EVENT_CATEGORIES.includes(c as (typeof EVENT_CATEGORIES)[number]));

  const where = {
    status: "APPROVED",
    endsAt: { gte: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7) },
    ...(cats.length > 0 ? { category: { in: cats } } : {}),
  };

  const events = await db.event.findMany({
    where,
    orderBy: { startsAt: "asc" },
    take: 200,
  });

  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const feedUrl = `${base}/calendar.ics`;
  const links = subscribeLinks(feedUrl);

  return (
    <div className="container-editorial pt-12 pb-12 md:pt-20">
      <header className="border-b border-foreground/10 pb-10">
        <div className="grid items-end gap-6 md:grid-cols-12">
          <div className="md:col-span-7">
            <p className="eyebrow text-accent">The Calendar</p>
            <h1 className="mt-4 font-serif text-display-xl tracking-tight text-balance">
              Every panel, mixer, trek, and long dinner.
            </h1>
          </div>
          <div className="md:col-span-5 md:text-right">
            <p className="text-[15px] leading-relaxed text-muted-foreground">
              Subscribe once and it lives in your calendar app. New events and edits sync automatically.
            </p>
            <div className="mt-5 flex md:justify-end">
              <SubscribeButton feedUrl={feedUrl} links={links} variant="primary" />
            </div>
          </div>
        </div>
      </header>

      <div className="mt-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <Suspense fallback={<div className="h-10" />}>
          <ViewSwitcher value={view} />
        </Suspense>
        <Suspense fallback={<div className="h-10" />}>
          <FilterBar />
        </Suspense>
      </div>

      <div className="mt-10">
        {events.length === 0 ? (
          <EmptyState />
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
          <ListView events={events} />
        )}
      </div>
    </div>
  );
}

function ListView({ events }: { events: Awaited<ReturnType<typeof db.event.findMany>> }) {
  const groups = groupBy(events, (e) => fmtDate(e.startsAt, "MMMM yyyy"));
  return (
    <div>
      {[...groups.entries()].map(([month, items]) => (
        <section key={month} className="mb-12">
          <div className="sticky top-16 z-10 -mx-5 mb-2 bg-background/90 px-5 py-3 backdrop-blur-md md:top-20 md:-mx-8 md:px-8">
            <p className="font-serif text-sm italic tracking-tight text-muted-foreground">{month}</p>
          </div>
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

function EmptyState() {
  return (
    <div className="border border-dashed border-foreground/15 px-6 py-20 text-center">
      <p className="font-serif text-2xl italic">Nothing matches the filter.</p>
      <p className="mt-3 text-[15px] text-muted-foreground">
        Loosen the categories or come back next week — the board is always adding.
      </p>
    </div>
  );
}
