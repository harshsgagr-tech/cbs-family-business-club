import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="container-editorial flex min-h-[70vh] items-center py-24">
      <div className="grid w-full items-end gap-12 md:grid-cols-12">
        <div className="md:col-span-7">
          <p className="font-serif text-[140px] leading-none tracking-tight text-foreground/15 md:text-[200px]">
            404
          </p>
        </div>
        <div className="md:col-span-5">
          <p className="eyebrow text-accent">Not in the archive</p>
          <h1 className="mt-4 font-serif text-display-lg tracking-tight text-balance">
            We don't have a page at that address.
          </h1>
          <p className="mt-4 text-[16px] leading-relaxed text-muted-foreground">
            Either the event has been removed, the URL is a typo, or you found a stray link. Try the calendar instead.
          </p>
          <div className="mt-6 flex gap-3">
            <Button asChild>
              <Link href="/events">Browse events</Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href="/">Home</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
