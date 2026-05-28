import { db } from "@/lib/db";
import { deleteGoogleEvent } from "@/lib/google-calendar";

export type CancelEventResult = {
  ok: true;
  slug: string;
  title: string;
  alreadyCancelled?: boolean;
  googleDeleted: boolean;
  googleStubbed: boolean;
};

export async function findEventByIdentifier(identifier: string) {
  const needle = identifier.trim();
  if (!needle) return null;

  const bySlug = await db.event.findUnique({ where: { slug: needle } });
  if (bySlug) return bySlug;

  const byId = await db.event.findUnique({ where: { id: needle } });
  if (byId) return byId;

  const candidates = await db.event.findMany({
    where: {
      OR: [
        { title: { contains: needle } },
        { slug: { contains: needle.toLowerCase().replace(/\s+/g, "-") } },
      ],
      status: { not: "CANCELLED" },
    },
    take: 5,
  });
  if (candidates.length === 1) return candidates[0];
  return null;
}

/**
 * Soft-delete: mark CANCELLED locally, remove from Google Calendar when write-back
 * is configured, and drop from subscriber feeds (ICS STATUS:CANCELLED).
 */
export async function cancelEventRecord(
  eventId: string,
  opts?: { reason?: string }
): Promise<CancelEventResult | { ok: false; error: string }> {
  const event = await db.event.findUnique({ where: { id: eventId } });
  if (!event) return { ok: false, error: "Event not found." };

  if (event.status === "CANCELLED") {
    return {
      ok: true,
      slug: event.slug,
      title: event.title,
      alreadyCancelled: true,
      googleDeleted: false,
      googleStubbed: true,
    };
  }

  const google = await deleteGoogleEvent(event.googleEventId);

  await db.event.update({
    where: { id: event.id },
    data: {
      status: "CANCELLED",
      description: opts?.reason
        ? `${event.description ?? ""}\n\n— Cancelled: ${opts.reason}`.trim()
        : event.description,
      lastSyncedAt: new Date(),
    },
  });

  return {
    ok: true,
    slug: event.slug,
    title: event.title,
    googleDeleted: google.deleted,
    googleStubbed: google.stubbed,
  };
}
