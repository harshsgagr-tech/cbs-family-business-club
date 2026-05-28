import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EventCard } from "@/components/events/event-card";
import { EventListRow } from "@/components/events/event-list-row";
import { SubscribeButton } from "@/components/events/subscribe-button";
import { getPastEvents, getUpcomingEvents } from "@/lib/events";
import { fmtDate, fmtRelativeDay, fmtTime } from "@/lib/format";
import { subscribeLinks } from "@/lib/ics";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function HomePage() {
  const [upcoming, past] = await Promise.all([
    getUpcomingEvents(8),
    getPastEvents(3),
  ]);
  const featured = upcoming[0];
  const nextThree = upcoming.slice(1, 4);
  const restUpcoming = upcoming.slice(4);

  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const feedUrl = `${base}/calendar.ics`;
  const subLinks = subscribeLinks(feedUrl);

  return (
    <>
      <Hero featured={featured} feedUrl={feedUrl} subLinks={subLinks} />

      <section className="container-editorial mt-24 md:mt-32">
        <SectionHead
          eyebrow="On the calendar"
          title="What's next"
          action={{ href: "/events", label: "Full calendar" }}
        />
        {nextThree.length === 0 ? (
          <EmptyUpcoming />
        ) : (
          <div className="mt-10 grid gap-10 md:grid-cols-3">
            {nextThree.map((e, i) => (
              <EventCard key={e.id} event={e} rank={i + 2} />
            ))}
          </div>
        )}
      </section>

      {restUpcoming.length > 0 && (
        <section className="container-editorial mt-24">
          <SectionHead eyebrow="Later this term" title="The longer view" />
          <div className="mt-6">
            {restUpcoming.map((e) => (
              <EventListRow key={e.id} event={e} />
            ))}
          </div>
        </section>
      )}

      <Manifesto />

      {past.length > 0 && (
        <section className="container-editorial mt-24">
          <SectionHead
            eyebrow="The archive"
            title="Recently, at the club"
            action={{ href: "/resources", label: "Resource library" }}
          />
          <div className="mt-10 grid gap-10 md:grid-cols-3">
            {past.map((e) => (
              <article
                key={e.id}
                className="border-t border-foreground/15 pt-6"
              >
                <p className="eyebrow text-muted-foreground">{fmtDate(e.startsAt, "MMM yyyy")}</p>
                <h3 className="mt-4 font-serif text-2xl leading-snug tracking-tight">
                  <Link href={`/events/${e.slug}`} className="link-underline">
                    {e.title}
                  </Link>
                </h3>
                <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-muted-foreground">
                  {e.description?.slice(0, 200)}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function Hero({
  featured,
  feedUrl,
  subLinks,
}: {
  featured: Awaited<ReturnType<typeof getUpcomingEvents>>[number] | undefined;
  feedUrl: string;
  subLinks: ReturnType<typeof subscribeLinks>;
}) {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 -z-10 grain" aria-hidden />
      <div className="container-editorial pt-14 pb-12 md:pt-24 md:pb-16">
        <div className="grid items-end gap-12 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className="eyebrow text-accent">Volume IX · Academic Year</p>
            <h1 className="mt-6 font-serif text-display-2xl text-balance text-foreground">
              The next generation,<br />
              <span className="italic text-accent">deliberating in public.</span>
            </h1>
            <p className="mt-8 max-w-xl text-pretty text-[17px] leading-relaxed text-muted-foreground md:text-[19px]">
              The Family Business Club at Columbia Business School convenes
              students, founders, and stewards of family enterprises for
              panels, treks, workshops, and the occasional long dinner. This is
              where we keep the calendar.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Button asChild size="lg">
                <Link href="/events">
                  Browse the calendar
                  <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
              <SubscribeButton
                feedUrl={feedUrl}
                links={subLinks}
                variant="outline"
                size="lg"
                label="Subscribe"
              />
              <Button asChild variant="ghost" size="lg">
                <Link href="/submit">Submit an event</Link>
              </Button>
            </div>
          </div>

          {featured && (
            <aside className="lg:col-span-4">
              <Link
                href={`/events/${featured.slug}`}
                className="group block border-t border-foreground/30 pt-6 transition-colors hover:border-accent"
              >
                <p className="eyebrow text-muted-foreground">Next up · {fmtRelativeDay(featured.startsAt)}</p>
                <h2 className="mt-4 font-serif text-[28px] leading-[1.15] tracking-tight text-foreground transition-colors group-hover:text-accent md:text-[32px]">
                  {featured.title}
                </h2>
                <p className="mt-4 text-[14px] text-muted-foreground">
                  {fmtTime(featured.startsAt)} ·{" "}
                  {featured.isVirtual ? "Virtual" : featured.location ?? "Location TBA"}
                </p>
                <p className="mt-6 inline-flex items-center gap-1.5 text-[13px] text-foreground">
                  Read the brief <ArrowUpRight className="h-3.5 w-3.5" />
                </p>
              </Link>
            </aside>
          )}
        </div>
      </div>
      <div className="rule-strong" />
    </section>
  );
}

function SectionHead({
  eyebrow,
  title,
  action,
}: {
  eyebrow: string;
  title: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="flex items-end justify-between gap-6">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="mt-3 font-serif text-display-lg tracking-tight text-foreground">
          {title}
        </h2>
      </div>
      {action && (
        <Link
          href={action.href}
          className="inline-flex shrink-0 items-center gap-1.5 text-sm text-foreground transition-colors hover:text-accent"
        >
          {action.label}
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

function EmptyUpcoming() {
  return (
    <div className="mt-10 border border-dashed border-foreground/15 px-6 py-16 text-center">
      <p className="font-serif text-2xl italic text-foreground">No events on the calendar — yet.</p>
      <p className="mt-3 text-[15px] text-muted-foreground">
        The board is finalizing the term. Check back shortly, or{" "}
        <Link className="link-underline" href="/submit">propose an event</Link>.
      </p>
    </div>
  );
}

function Manifesto() {
  return (
    <section className="container-editorial mt-32">
      <div className="grid gap-12 border-y border-foreground/15 py-16 md:grid-cols-12 md:py-24">
        <div className="md:col-span-3">
          <p className="eyebrow">A note from the board</p>
        </div>
        <div className="md:col-span-9">
          <p className="font-serif text-display-lg leading-[1.15] tracking-tight text-balance">
            Most business schools teach the <em>founding</em>. We're interested in the part nobody writes about — the <span className="text-accent">handoff</span>.
          </p>
          <p className="mt-8 max-w-2xl text-[16px] leading-relaxed text-muted-foreground">
            Family enterprises generate a majority of global GDP and almost
            none of the case studies. The Family Business Club is the small,
            serious room at CBS where the people running them — and the people
            who one day will — get to compare notes honestly.
          </p>
        </div>
      </div>
    </section>
  );
}
