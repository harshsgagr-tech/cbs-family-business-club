import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { CategoryMark } from "@/components/events/category-mark";
import { fmtDate, fmtRange, fmtTime } from "@/lib/format";
import { cn } from "@/lib/utils";

type Props = {
  event: {
    slug: string;
    title: string;
    startsAt: Date | string;
    endsAt: Date | string;
    category: string;
    location: string | null;
    isVirtual: boolean;
  };
  className?: string;
};

export function EventListRow({ event, className }: Props) {
  return (
    <Link
      href={`/events/${event.slug}`}
      className={cn(
        "group relative grid grid-cols-12 items-baseline gap-x-6 gap-y-3 border-b border-foreground/10 py-7 transition-colors hover:bg-foreground/[0.025]",
        className
      )}
    >
      <div className="col-span-12 md:col-span-3">
        <div className="flex items-baseline gap-3 md:block">
          <p className="font-serif text-2xl tracking-tight text-foreground md:text-[26px]">
            {fmtDate(event.startsAt, "MMM d")}
          </p>
          <p className="text-[13px] text-muted-foreground md:mt-1">
            {fmtDate(event.startsAt, "EEEE")} · {fmtTime(event.startsAt)}
          </p>
        </div>
      </div>
      <div className="col-span-12 md:col-span-7">
        <CategoryMark category={event.category} />
        <h3 className="mt-2 font-serif text-2xl leading-snug tracking-tight text-foreground transition-colors group-hover:text-accent md:text-[28px]">
          {event.title}
        </h3>
        {(event.location || event.isVirtual) && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <MapPin className="h-3.5 w-3.5" />
            {event.isVirtual ? "Virtual" : event.location}
          </p>
        )}
      </div>
      <div className="col-span-12 hidden items-center justify-end gap-2 text-[13px] text-muted-foreground md:col-span-2 md:flex">
        <span className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </div>
      <div className="col-span-12 mt-1 text-[12px] text-muted-foreground md:hidden">
        {fmtRange(event.startsAt, event.endsAt)}
      </div>
    </Link>
  );
}
