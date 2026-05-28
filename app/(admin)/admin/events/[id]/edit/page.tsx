import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { db } from "@/lib/db";
import { EventForm } from "@/components/admin/event-form";
import { toDatetimeLocalValue } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireCapability("editEvent");
  if (!session) redirect("/no-access");

  const { id } = await params;
  const event = await db.event.findUnique({ where: { id } });
  if (!event) notFound();
  if (event.status === "CANCELLED") {
    redirect("/admin/events");
  }

  const tz = event.timezone || process.env.NEXT_PUBLIC_DEFAULT_TZ || "America/New_York";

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
        <h1 className="mt-3 font-serif text-display-lg tracking-tight">Edit event.</h1>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
          Changes go live on the public calendar immediately.
        </p>
      </header>

      <div className="mt-12">
        <EventForm
          mode="edit"
          initial={{
            id: event.id,
            title: event.title,
            description: event.description ?? "",
            category: event.category,
            startsAt: toDatetimeLocalValue(event.startsAt, tz),
            endsAt: toDatetimeLocalValue(event.endsAt, tz),
            isVirtual: event.isVirtual,
            location: event.location ?? "",
            meetingUrl: event.meetingUrl ?? "",
            capacity: event.capacity != null ? String(event.capacity) : "",
          }}
        />
      </div>
    </div>
  );
}
