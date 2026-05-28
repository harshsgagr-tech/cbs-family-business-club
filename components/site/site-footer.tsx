import Link from "next/link";
import { Wordmark } from "@/components/site/wordmark";

export function SiteFooter() {
  return (
    <footer className="mt-32 border-t border-foreground/10">
      <div className="container-editorial grid gap-12 py-16 md:grid-cols-12">
        <div className="md:col-span-5">
          <Wordmark />
          <p className="mt-6 max-w-sm text-pretty text-[15px] leading-relaxed text-muted-foreground">
            A forum at Columbia Business School for next-generation operators,
            founders, and stewards of family enterprises.
          </p>
        </div>
        <div className="md:col-span-3">
          <p className="eyebrow mb-4">Browse</p>
          <ul className="space-y-2 text-[15px]">
            <li><Link className="link-underline" href="/events">Upcoming events</Link></li>
            <li><Link className="link-underline" href="/speakers">Speakers</Link></li>
            <li><Link className="link-underline" href="/resources">Resource library</Link></li>
            <li><Link className="link-underline" href="/about">About the club</Link></li>
          </ul>
        </div>
        <div className="md:col-span-4">
          <p className="eyebrow mb-4">Get involved</p>
          <ul className="space-y-2 text-[15px]">
            <li><Link className="link-underline" href="/submit">Submit an event</Link></li>
            <li><Link className="link-underline" href="/events?subscribe=1">Subscribe to the calendar</Link></li>
            <li><a className="link-underline" href="mailto:fbc@gsb.columbia.edu">Email the board</a></li>
            <li><Link className="link-underline" href="/admin">Admin</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-foreground/10">
        <div className="container-editorial flex flex-col items-start justify-between gap-4 py-6 text-xs text-muted-foreground md:flex-row md:items-center">
          <p>© {new Date().getFullYear()} CBS Family Business Club. A student organization at Columbia Business School.</p>
          <p className="font-serif italic">Stewardship over scale.</p>
        </div>
      </div>
    </footer>
  );
}
