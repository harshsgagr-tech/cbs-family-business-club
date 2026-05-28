/**
 * Chat tools — the only way the assistant changes state.
 *
 * Every tool wraps an existing API capability and re-checks permissions, so
 * the chat surface inherits the same role gates as the rest of the app.
 * Returns plain JSON the model can describe in natural language.
 */

import { tool } from "ai";
import { z } from "zod";
import type { Session } from "next-auth";
import { db } from "@/lib/db";
import { can, normalizeRole, ROLES } from "@/lib/roles";
import { isAdminEmail } from "@/lib/auth";
import { writeEvent } from "@/lib/google-calendar";
import { cancelEventRecord, findEventByIdentifier } from "@/lib/event-cancel";
import { slugify, uniqueSlug } from "@/lib/slug";
import { EVENT_CATEGORIES } from "@/lib/categories";

type ToolSession = Pick<Session, "user"> & {
  user: { id: string; email?: string | null; role: string };
};

function deny(reason: string) {
  return { ok: false, error: reason } as const;
}

async function findSubmission(needle: string) {
  const byId = await db.submission.findUnique({ where: { id: needle } }).catch(() => null);
  if (byId) return byId;
  return db.submission.findFirst({
    where: {
      status: "PENDING",
      OR: [
        { title: { contains: needle } },
        { submitterName: { contains: needle } },
        { submitterEmail: { contains: needle } },
      ],
    },
    orderBy: { createdAt: "desc" },
  });
}

export function buildChatTools(session: ToolSession) {
  const role = normalizeRole(session.user.role);
  const tz = process.env.NEXT_PUBLIC_DEFAULT_TZ ?? "America/New_York";

  // ---------- READ TOOLS (any signed-in user; route already gates EDITOR+) ----------

  const getCurrentTime = tool({
    description:
      "Returns the current ISO date/time and the club's default timezone. Call this whenever the user uses relative times ('next Tuesday', 'tomorrow') so dates resolve correctly.",
    inputSchema: z.object({}),
    execute: async () => ({ nowIso: new Date().toISOString(), timezone: tz }),
  });

  const listEvents = tool({
    description:
      "List events on the club calendar. window='upcoming' for events from now forward, 'past' for events that have ended.",
    inputSchema: z.object({
      window: z.enum(["upcoming", "past"]).default("upcoming"),
      limit: z.number().int().min(1).max(50).default(10),
      category: z.enum(EVENT_CATEGORIES).optional().describe("Filter to one category."),
    }),
    execute: async ({ window, limit, category }) => {
      const now = new Date();
      const events = await db.event.findMany({
        where: {
          status: "APPROVED",
          ...(window === "upcoming" ? { endsAt: { gte: now } } : { endsAt: { lt: now } }),
          ...(category ? { category } : {}),
        },
        orderBy: { startsAt: window === "upcoming" ? "asc" : "desc" },
        take: limit,
        select: {
          id: true,
          slug: true,
          title: true,
          startsAt: true,
          endsAt: true,
          category: true,
          location: true,
          isVirtual: true,
          status: true,
        },
      });
      return { ok: true, count: events.length, events };
    },
  });

  const searchEvents = tool({
    description: "Search events by a phrase in the title or description. Returns up to 10 matches.",
    inputSchema: z.object({ query: z.string().min(2) }),
    execute: async ({ query }) => {
      const events = await db.event.findMany({
        where: {
          status: "APPROVED",
          OR: [{ title: { contains: query } }, { description: { contains: query } }],
        },
        orderBy: { startsAt: "desc" },
        take: 10,
        select: { id: true, slug: true, title: true, startsAt: true, category: true, location: true },
      });
      return { ok: true, count: events.length, events };
    },
  });

  // ---------- EDITOR TOOLS ----------

  const createEvent = tool({
    description:
      "Create a new event on the club calendar and publish it immediately. Use ISO 8601 with timezone (e.g. 2026-09-15T18:00:00-04:00). For relative dates, call getCurrentTime first.",
    inputSchema: z.object({
      title: z.string().min(4).max(140),
      category: z.enum(EVENT_CATEGORIES),
      startsAt: z.string().describe("ISO 8601, e.g. 2026-09-15T18:00:00-04:00"),
      endsAt: z.string().describe("ISO 8601, must be after startsAt"),
      description: z.string().max(5000).optional(),
      location: z.string().max(240).optional(),
      isVirtual: z.boolean().default(false),
      meetingUrl: z.string().url().optional(),
      capacity: z.number().int().positive().optional(),
    }),
    execute: async (input) => {
      const startsAt = new Date(input.startsAt);
      const endsAt = new Date(input.endsAt);
      if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
        return deny("Invalid date format. Use ISO 8601 like 2026-09-15T18:00:00-04:00.");
      }
      if (endsAt <= startsAt) return deny("endsAt must be after startsAt.");

      const taken = new Set(
        (await db.event.findMany({ select: { slug: true } })).map((e) => e.slug)
      );
      const slug = uniqueSlug(slugify(input.title), taken);

      let googleEventId: string | undefined;
      let stubbed = true;
      try {
        const written = await writeEvent({
          title: input.title,
          description: input.description,
          startsAt,
          endsAt,
          timezone: tz,
          location: input.location,
          meetingUrl: input.meetingUrl,
        });
        googleEventId = written.googleEventId;
        stubbed = written.stubbed;
      } catch (err) {
        return deny(err instanceof Error ? err.message : "Couldn't write to Google Calendar.");
      }

      const event = await db.event.create({
        data: {
          slug,
          title: input.title,
          description: input.description ?? null,
          startsAt,
          endsAt,
          timezone: tz,
          location: input.location ?? null,
          isVirtual: input.isVirtual ?? false,
          meetingUrl: input.meetingUrl ?? null,
          category: input.category,
          capacity: input.capacity ?? null,
          status: "APPROVED",
          source: stubbed ? "admin" : "google",
          googleEventId,
          submittedById: session.user.id,
        },
      });

      return {
        ok: true,
        slug: event.slug,
        url: `/events/${event.slug}`,
        stubbedGoogleSync: stubbed,
        message: stubbed
          ? `Created — published locally. (Google Calendar write-back is still stubbed in this environment.)`
          : `Created and pushed to Google Calendar.`,
      };
    },
  });

  const cancelEvent = tool({
    description:
      "Cancel an upcoming event. Identify it by slug, ID, or a unique fragment of the title. Subscribers' calendars will remove it on their next sync.",
    inputSchema: z.object({
      identifier: z.string().min(2).describe("slug, ID, or unique title fragment"),
      reason: z.string().max(500).optional(),
    }),
    execute: async ({ identifier, reason }) => {
      const event = await findEventByIdentifier(identifier);
      if (!event) return deny(`Couldn't find an event matching "${identifier}".`);
      const result = await cancelEventRecord(event.id, { reason });
      if (!result.ok) return deny(result.error);
      return {
        ok: true,
        slug: result.slug,
        title: result.title,
        alreadyCancelled: result.alreadyCancelled,
        googleDeleted: result.googleDeleted,
        googleStubbed: result.googleStubbed,
        message: result.googleStubbed
          ? `Cancelled on the site. Google Calendar delete is stubbed until GOOGLE_WRITE_MODE=service-account is set.`
          : result.googleDeleted
            ? `Cancelled and removed from Google Calendar.`
            : `Cancelled on the site.`,
      };
    },
  });

  // ---------- ADMIN TOOLS ----------

  const listPendingSubmissions = tool({
    description: "List submissions awaiting approval. Returns up to 25 with title, submitter, proposed datetime.",
    inputSchema: z.object({}),
    execute: async () => {
      const subs = await db.submission.findMany({
        where: { status: "PENDING" },
        orderBy: { createdAt: "asc" },
        take: 25,
        select: {
          id: true,
          title: true,
          submitterName: true,
          submitterEmail: true,
          proposedStart: true,
          proposedEnd: true,
          category: true,
          location: true,
        },
      });
      return { ok: true, count: subs.length, submissions: subs };
    },
  });

  const approveSubmission = tool({
    description:
      "Approve a pending submission and publish it as an event. Identify by ID, submitter email, or unique title fragment.",
    inputSchema: z.object({
      identifier: z.string().min(2),
      reviewerNotes: z.string().max(2000).optional(),
    }),
    execute: async ({ identifier, reviewerNotes }) => {
      const sub = await findSubmission(identifier);
      if (!sub) return deny(`No pending submission matched "${identifier}".`);
      if (sub.status !== "PENDING") return deny(`Submission already ${sub.status.toLowerCase()}.`);

      let googleEventId: string | undefined;
      let stubbed = true;
      try {
        const written = await writeEvent({
          title: sub.title,
          description: sub.description,
          startsAt: sub.proposedStart,
          endsAt: sub.proposedEnd,
          timezone: sub.timezone,
          location: sub.location ?? undefined,
          meetingUrl: sub.meetingUrl ?? undefined,
        });
        googleEventId = written.googleEventId;
        stubbed = written.stubbed;
      } catch (err) {
        return deny(err instanceof Error ? err.message : "Couldn't write to Google Calendar.");
      }

      const taken = new Set(
        (await db.event.findMany({ select: { slug: true } })).map((e) => e.slug)
      );
      const slug = uniqueSlug(slugify(sub.title), taken);

      const event = await db.event.create({
        data: {
          slug,
          title: sub.title,
          description: sub.description,
          startsAt: sub.proposedStart,
          endsAt: sub.proposedEnd,
          timezone: sub.timezone,
          location: sub.location,
          isVirtual: sub.isVirtual,
          meetingUrl: sub.meetingUrl,
          category: sub.category,
          coverImage: sub.coverImage,
          status: "APPROVED",
          source: stubbed ? "submission" : "google",
          googleEventId,
          submittedById: sub.submitterId,
        },
      });

      await db.submission.update({
        where: { id: sub.id },
        data: {
          status: "APPROVED",
          reviewerNotes: reviewerNotes ?? null,
          reviewedAt: new Date(),
          reviewedById: session.user.id,
          publishedEventId: event.id,
        },
      });

      return { ok: true, slug: event.slug, title: event.title, url: `/events/${event.slug}` };
    },
  });

  const rejectSubmission = tool({
    description: "Reject a pending submission. The reason will be saved as reviewer notes.",
    inputSchema: z.object({
      identifier: z.string().min(2),
      reason: z.string().min(3).max(2000),
    }),
    execute: async ({ identifier, reason }) => {
      const sub = await findSubmission(identifier);
      if (!sub) return deny(`No pending submission matched "${identifier}".`);
      if (sub.status !== "PENDING") return deny(`Submission already ${sub.status.toLowerCase()}.`);
      await db.submission.update({
        where: { id: sub.id },
        data: {
          status: "REJECTED",
          reviewerNotes: reason,
          reviewedAt: new Date(),
          reviewedById: session.user.id,
        },
      });
      return { ok: true, title: sub.title };
    },
  });

  const setUserRole = tool({
    description:
      "Change another user's role. Use email to identify them. Roles: VIEWER (default), EDITOR (can create events), ADMIN.",
    inputSchema: z.object({
      email: z.string().email(),
      role: z.enum(ROLES),
    }),
    execute: async ({ email, role: targetRole }) => {
      const target = await db.user.findUnique({ where: { email: email.toLowerCase() } });
      if (!target) return deny(`No signed-in user with email ${email}. They have to sign in once first.`);
      if (target.id === session.user.id && targetRole !== "ADMIN") {
        return deny("You can't demote yourself. Ask another admin.");
      }
      if (isAdminEmail(target.email) && targetRole !== "ADMIN") {
        return deny(`${email} is on the ADMIN_EMAILS allowlist — remove them there first.`);
      }
      await db.user.update({ where: { id: target.id }, data: { role: targetRole } });
      return { ok: true, email, role: targetRole };
    },
  });

  return {
    getCurrentTime,
    listEvents,
    searchEvents,
    ...(can(role, "createEvent") ? { createEvent, cancelEvent } : {}),
    ...(can(role, "approveSubmissions")
      ? { listPendingSubmissions, approveSubmission, rejectSubmission }
      : {}),
    ...(can(role, "manageRoles") ? { setUserRole } : {}),
  };
}
