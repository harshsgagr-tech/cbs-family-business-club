"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { EVENT_CATEGORIES, CATEGORY_META } from "@/lib/categories";
import { cn } from "@/lib/utils";

export function FilterBar() {
  const router = useRouter();
  const params = useSearchParams();
  const active = useMemo(
    () => new Set((params.get("cats") ?? "").split(",").filter(Boolean)),
    [params]
  );

  const toggle = (cat: string) => {
    const next = new Set(active);
    if (next.has(cat)) next.delete(cat);
    else next.add(cat);
    const url = new URLSearchParams(params.toString());
    if (next.size === 0) url.delete("cats");
    else url.set("cats", Array.from(next).join(","));
    router.replace(`?${url.toString()}`, { scroll: false });
  };

  const clear = () => {
    const url = new URLSearchParams(params.toString());
    url.delete("cats");
    router.replace(`?${url.toString()}`, { scroll: false });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={clear}
        className={cn(
          "inline-flex items-center border border-foreground/15 px-3 py-1.5 text-[11px] uppercase tracking-[0.16em] transition-colors",
          active.size === 0
            ? "border-foreground bg-foreground text-background"
            : "text-muted-foreground hover:border-foreground/40 hover:text-foreground"
        )}
      >
        All
      </button>
      {EVENT_CATEGORIES.map((cat) => {
        const meta = CATEGORY_META[cat];
        const on = active.has(cat);
        return (
          <button
            key={cat}
            type="button"
            onClick={() => toggle(cat)}
            className={cn(
              "group inline-flex items-center gap-2 border px-3 py-1.5 text-[11px] uppercase tracking-[0.16em] transition-colors",
              on
                ? "border-foreground bg-foreground text-background"
                : "border-foreground/15 text-muted-foreground hover:border-foreground/40 hover:text-foreground"
            )}
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", meta.dotClass)} />
            {meta.label}
          </button>
        );
      })}
    </div>
  );
}
