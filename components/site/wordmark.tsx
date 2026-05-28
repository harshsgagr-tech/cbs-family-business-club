import Link from "next/link";
import { cn } from "@/lib/utils";

export function Wordmark({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <Link
      href="/"
      className={cn(
        "group flex items-baseline gap-3 text-foreground transition-opacity hover:opacity-90",
        className
      )}
    >
      <span
        aria-hidden
        className="inline-flex h-7 w-7 items-center justify-center border border-foreground/30 font-serif text-[15px] leading-none tracking-tight text-foreground/90"
      >
        F<span className="text-accent">·</span>B
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-serif text-[17px] tracking-tight">Family Business Club</span>
          <span className="mt-1 text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
            Columbia Business School
          </span>
        </span>
      )}
    </Link>
  );
}
