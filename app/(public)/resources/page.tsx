import Link from "next/link";

export default function ResourcesPlaceholder() {
  return (
    <div className="container-editorial flex min-h-[60vh] items-center py-24">
      <div className="max-w-xl">
        <p className="eyebrow text-accent">Coming in pass three</p>
        <h1 className="mt-4 font-serif text-display-lg tracking-tight text-balance">
          The resource library is being built.
        </h1>
        <p className="mt-4 text-[16px] leading-relaxed text-muted-foreground">
          Slide decks, recordings, readings, and case studies — searchable and access-gated where appropriate.
          For now, look for resources attached directly to past event pages.
        </p>
        <p className="mt-6 text-sm">
          <Link className="link-underline" href="/events">Browse the calendar →</Link>
        </p>
      </div>
    </div>
  );
}
