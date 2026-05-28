import * as React from "react";
import { cn } from "@/lib/utils";

export function Badge({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 border border-foreground/15 bg-background/40 px-2.5 py-1 text-[11px] uppercase tracking-[0.14em] text-foreground/80",
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
