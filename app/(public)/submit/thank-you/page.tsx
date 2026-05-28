import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ThankYou() {
  return (
    <div className="container-editorial flex min-h-[60vh] items-center py-24">
      <div className="mx-auto max-w-2xl text-center">
        <p className="eyebrow text-accent">Received</p>
        <h1 className="mt-6 font-serif text-display-xl tracking-tight">
          Thank you. Your event is in the queue.
        </h1>
        <p className="mx-auto mt-6 max-w-md text-[16px] leading-relaxed text-muted-foreground">
          A board member will review within 48 hours. You'll get an email when
          there's a decision — and another note if we have follow-up questions.
        </p>
        <div className="mt-10 flex items-center justify-center gap-4">
          <Button asChild variant="outline">
            <Link href="/events">Back to the calendar</Link>
          </Button>
          <Button asChild variant="link">
            <Link href="/submit">Submit another</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
