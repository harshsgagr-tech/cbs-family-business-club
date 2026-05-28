import { db } from "@/lib/db";

export function getUpcomingEvents(limit = 12) {
  return db.event.findMany({
    where: {
      status: "APPROVED",
      endsAt: { gte: new Date() },
    },
    orderBy: { startsAt: "asc" },
    take: limit,
  });
}

export function getPastEvents(limit = 12) {
  return db.event.findMany({
    where: {
      status: "APPROVED",
      endsAt: { lt: new Date() },
    },
    orderBy: { startsAt: "desc" },
    take: limit,
  });
}

export function getEventBySlug(slug: string) {
  return db.event.findUnique({ where: { slug } });
}

export function getAllSlugs() {
  return db.event.findMany({
    where: { status: "APPROVED" },
    select: { slug: true, updatedAt: true },
  });
}
