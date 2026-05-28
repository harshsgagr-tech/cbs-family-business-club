"use client";

import * as React from "react";
import Link from "next/link";
import {
  addDays,
  addWeeks,
  eachDayOfInterval,
  endOfWeek,
  format,
  isToday,
  startOfWeek,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CATEGORY_META, categoryFromString } from "@/lib/categories";
import { cn } from "@/lib/utils";

type EventLite = {
  id: string;
  slug: string;
  title: string;
  startsAt: string | Date;
  endsAt: string | Date;
  category: string;
  location: string | null;
  isVirtual: boolean;
};

export function WeekGrid({ events }: { events: EventLite[] }) {
  const [cursor, setCursor] = React.useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));
  const days = eachDayOfInterval({
    start: cursor,
    end: endOfWeek(cursor, { weekStartsOn: 1 }),
  });

  const byDay = React.useMemo(() => {
    const m = new Map<string, EventLite[]>();
    for (const e of events) {
      const k = format(new Date(e.startsAt), "yyyy-MM-dd");
      const arr = m.get(k) ?? [];
      arr.push(e);
      m.set(k, arr);
    }
    for (const arr of m.values()) {
      arr.sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));
    }
    return m;
  }, [events]);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h3 className="font-serif text-display-lg tracking-tight">
          Week of {format(cursor, "MMM d")} <span className="text-muted-foreground">— {format(addDays(cursor, 6), "MMM d")}</span>
        </h3>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous week"
            onClick={() => setCursor((c) => addWeeks(c, -1))}
            className="inline-flex h-9 w-9 items-center justify-center border border-foreground/15 hover:bg-foreground hover:text-background"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setCursor(startOfWeek(new Date(), { weekStartsOn: 1 }))}
            className="border border-foreground/15 px-3 py-2 text-[11px] uppercase tracking-[0.16em] hover:bg-foreground hover:text-background"
          >
            This week
          </button>
          <button
            type="button"
            aria-label="Next week"
            onClick={() => setCursor((c) => addWeeks(c, 1))}
            className="inline-flex h-9 w-9 items-center justify-center border border-foreground/15 hover:bg-foreground hover:text-background"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-px border border-foreground/10 bg-foreground/10 md:grid-cols-7">
        {days.map((d) => {
          const key = format(d, "yyyy-MM-dd");
          const list = byDay.get(key) ?? [];
          return (
            <div key={key} className="min-h-[260px] bg-background p-4">
              <div className="mb-3 flex items-baseline justify-between border-b border-foreground/10 pb-2">
                <p className={cn("font-serif text-lg tracking-tight", isToday(d) && "text-accent")}>
                  {format(d, "EEE")}
                </p>
                <p className={cn("font-serif text-xl", isToday(d) ? "text-accent" : "text-foreground")}>
                  {format(d, "d")}
                </p>
              </div>
              {list.length === 0 ? (
                <p className="text-[12px] italic text-muted-foreground">—</p>
              ) : (
                <ul className="space-y-3">
                  {list.map((e) => {
                    const meta = CATEGORY_META[categoryFromString(e.category)];
                    return (
                      <li key={e.id}>
                        <Link
                          href={`/events/${e.slug}`}
                          className="block group"
                        >
                          <span className={cn("eyebrow", meta.tokenClass)}>
                            {format(new Date(e.startsAt), "h:mm a")}
                          </span>
                          <p className="mt-1 line-clamp-3 font-serif text-[15px] leading-snug text-foreground transition-colors group-hover:text-accent">
                            {e.title}
                          </p>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
