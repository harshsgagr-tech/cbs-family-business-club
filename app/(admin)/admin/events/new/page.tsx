import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { EventCreateForm } from "@/components/admin/event-create-form";

export const dynamic = "force-dynamic";

export default async function NewEventPage() {
  const session = await requireCapability("createEvent");
  if (!session) redirect("/no-access");

  return (
    <div className="container-editorial py-12 md:py-16">
      <Link
        href="/admin/events"
        className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All events
      </Link>

      <header className="mt-6 border-b border-foreground/10 pb-10">
        <p className="eyebrow text-accent">Editor</p>
        <h1 className="mt-3 font-serif text-display-lg tracking-tight">
          Create an event.
        </h1>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
          This bypasses the submission queue and goes straight onto the public calendar.
        </p>
      </header>

      <div className="mt-12">
        <EventCreateForm />
      </div>
    </div>
  );
}
