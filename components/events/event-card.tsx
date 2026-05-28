import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CategoryMark } from "@/components/events/category-mark";
import { fmtDate, fmtTime } from "@/lib/format";
import { cn } from "@/lib/utils";

type Props = {
  event: {
    slug: string;
    title: string;
    description: string | null;
    startsAt: Date | string;
    category: string;
    location: string | null;
    isVirtual: boolean;
  };
  rank?: number;
  className?: string;
};

export function EventCard({ event, rank, className }: Props) {
  return (
    <Link
      href={`/events/${event.slug}`}
      className={cn(
        "group relative flex h-full flex-col justify-between border-t border-foreground/15 pt-6 transition-colors",
        "hover:border-foreground/60",
        className
      )}
    >
      <div>
        <div className="flex items-center justify-between">
          <CategoryMark category={event.category} />
          {rank !== undefined && (
            <span className="font-serif text-xs italic text-muted-foreground">
              No. {String(rank).padStart(2, "0")}
            </span>
          )}
        </div>
        <h3 className="mt-4 font-serif text-[26px] leading-[1.15] tracking-tight text-foreground transition-colors group-hover:text-accent md:text-[30px]">
          {event.title}
        </h3>
        {event.description && (
          <p className="mt-3 line-clamp-3 text-pretty text-[15px] leading-relaxed text-muted-foreground">
            {stripMarkdown(event.description)}
          </p>
        )}
      </div>
      <div className="mt-8 flex items-end justify-between border-t border-foreground/10 pt-4">
        <div>
          <p className="font-serif text-lg text-foreground">
            {fmtDate(event.startsAt, "MMMM d")}
          </p>
          <p className="text-[13px] text-muted-foreground">
            {fmtTime(event.startsAt)} · {event.isVirtual ? "Virtual" : event.location ?? "Location TBA"}
          </p>
        </div>
        <ArrowUpRight className="h-5 w-5 text-foreground/60 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
      </div>
    </Link>
  );
}

function stripMarkdown(s: string): string {
  return s
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
}
