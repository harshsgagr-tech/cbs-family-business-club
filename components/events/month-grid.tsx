"use client";

import * as React from "react";
import Link from "next/link";
import {
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  eachDayOfInterval,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CATEGORY_META, categoryFromString } from "@/lib/categories";
import { cn } from "@/lib/utils";

type EventLite = {
  id: string;
  slug: string;
  title: string;
  startsAt: string | Date;
  category: string;
};

export function MonthGrid({ events }: { events: EventLite[] }) {
  const [cursor, setCursor] = React.useState(() => startOfMonth(new Date()));

  const days = React.useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 0 });
    const end = endOfWeek(endOfMonth(cursor), { weekStartsOn: 0 });
    return eachDayOfInterval({ start, end });
  }, [cursor]);

  const byDay = React.useMemo(() => {
    const m = new Map<string, EventLite[]>();
    for (const e of events) {
      const k = format(new Date(e.startsAt), "yyyy-MM-dd");
      const arr = m.get(k) ?? [];
      arr.push(e);
      m.set(k, arr);
    }
    return m;
  }, [events]);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h3 className="font-serif text-display-lg tracking-tight">
          {format(cursor, "MMMM yyyy")}
        </h3>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => setCursor((c) => addMonths(c, -1))}
            className="inline-flex h-9 w-9 items-center justify-center border border-foreground/15 text-foreground transition-colors hover:bg-foreground hover:text-background"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setCursor(startOfMonth(new Date()))}
            className="border border-foreground/15 px-3 py-2 text-[11px] uppercase tracking-[0.16em] text-foreground transition-colors hover:bg-foreground hover:text-background"
          >
            Today
          </button>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => setCursor((c) => addMonths(c, 1))}
            className="inline-flex h-9 w-9 items-center justify-center border border-foreground/15 text-foreground transition-colors hover:bg-foreground hover:text-background"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 border-l border-t border-foreground/10">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div
            key={d}
            className="border-b border-r border-foreground/10 bg-muted/30 px-2 py-2 text-[11px] uppercase tracking-[0.18em] text-muted-foreground"
          >
            {d}
          </div>
        ))}
        {days.map((day) => {
          const key = format(day, "yyyy-MM-dd");
          const list = byDay.get(key) ?? [];
          const inMonth = isSameMonth(day, cursor);
          return (
            <div
              key={key}
              className={cn(
                "min-h-[112px] border-b border-r border-foreground/10 p-2 transition-colors",
                inMonth ? "bg-background" : "bg-muted/20 text-muted-foreground/70",
                isToday(day) && "ring-1 ring-inset ring-accent"
              )}
            >
              <div className="mb-1 flex items-baseline justify-between">
                <span
                  className={cn(
                    "font-serif text-sm tracking-tight",
                    isToday(day) && "font-bold text-accent"
                  )}
                >
                  {format(day, "d")}
                </span>
              </div>
              <ul className="space-y-1">
                {list.slice(0, 3).map((e) => {
                  const meta = CATEGORY_META[categoryFromString(e.category)];
                  return (
                    <li key={e.id}>
                      <Link
                        href={`/events/${e.slug}`}
                        className="group flex items-start gap-1.5 text-left text-[11px] leading-snug text-foreground/90 transition-colors hover:text-accent"
                      >
                        <span className={cn("mt-1 h-1.5 w-1.5 shrink-0 rounded-full", meta.dotClass)} />
                        <span className="line-clamp-2">{e.title}</span>
                      </Link>
                    </li>
                  );
                })}
                {list.length > 3 && (
                  <li className="text-[10px] text-muted-foreground">
                    + {list.length - 3} more
                  </li>
                )}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
