import Link from "next/link";

export default function SpeakersPlaceholder() {
  return (
    <div className="container-editorial flex min-h-[60vh] items-center py-24">
      <div className="max-w-xl">
        <p className="eyebrow text-accent">Coming in pass two</p>
        <h1 className="mt-4 font-serif text-display-lg tracking-tight text-balance">
          The speaker directory is being assembled.
        </h1>
        <p className="mt-4 text-[16px] leading-relaxed text-muted-foreground">
          We're collecting profiles of every operator, founder, and steward who has appeared at FBC.
          The directory will be searchable by industry, generation, and region. Until then, you'll find guest names on each event page.
        </p>
        <p className="mt-6 text-sm">
          <Link className="link-underline" href="/events">Browse upcoming events →</Link>
        </p>
      </div>
    </div>
  );
}
