"use client";

import * as React from "react";
import { Calendar, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function AddToCalendar({
  slug,
  googleUrl,
  outlookUrl,
}: {
  slug: string;
  googleUrl: string;
  outlookUrl: string;
}) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function onClick(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-11 items-center gap-2 border border-foreground/20 px-4 text-sm transition-colors hover:bg-foreground hover:text-background"
      >
        <Calendar className="h-4 w-4" />
        Add to calendar
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-2 min-w-[220px] border border-foreground/15 bg-card shadow-lg">
          <a
            href={googleUrl}
            target="_blank"
            rel="noopener"
            className="block px-4 py-3 text-sm hover:bg-muted"
          >
            Google Calendar
          </a>
          <a
            href={outlookUrl}
            target="_blank"
            rel="noopener"
            className="block px-4 py-3 text-sm hover:bg-muted"
          >
            Outlook
          </a>
          <a
            href={`/api/events/ics/${slug}`}
            className="block border-t border-foreground/10 px-4 py-3 text-sm hover:bg-muted"
          >
            Apple Calendar (.ics)
          </a>
        </div>
      )}
    </div>
  );
}
