import { db } from "@/lib/db";
import type { EventCreateInput } from "@/lib/validation";
import { updateGoogleEvent } from "@/lib/google-calendar";

export type UpdateEventResult = {
  ok: true;
  slug: string;
  googleUpdated: boolean;
  googleStubbed: boolean;
};

export async function updateEventRecord(
  eventId: string,
  input: EventCreateInput
): Promise<UpdateEventResult | { ok: false; error: string }> {
  const event = await db.event.findUnique({ where: { id: eventId } });
  if (!event) return { ok: false, error: "Event not found." };
  if (event.status === "CANCELLED") {
    return { ok: false, error: "Cancelled events can't be edited. Create a new event instead." };
  }

  const google = await updateGoogleEvent(event.googleEventId, {
    title: input.title,
    description: input.description || undefined,
    startsAt: input.startsAt,
    endsAt: input.endsAt,
    timezone: input.timezone,
    location: input.isVirtual ? undefined : input.location || undefined,
    meetingUrl: input.isVirtual ? input.meetingUrl || undefined : undefined,
  });

  await db.event.update({
    where: { id: eventId },
    data: {
      title: input.title,
      description: input.description || null,
      category: input.category,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      timezone: input.timezone,
      location: input.isVirtual ? null : input.location || null,
      isVirtual: input.isVirtual,
      meetingUrl: input.isVirtual ? input.meetingUrl || null : null,
      coverImage: input.coverImage || null,
      capacity: input.capacity ?? null,
      lastSyncedAt: new Date(),
    },
  });

  return {
    ok: true,
    slug: event.slug,
    googleUpdated: google.updated,
    googleStubbed: google.stubbed,
  };
}
