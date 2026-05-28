import { z } from "zod";
import { EVENT_CATEGORIES } from "@/lib/categories";

const CBS_DOMAINS = ["columbia.edu", "gsb.columbia.edu"];

export const cbsEmail = z
  .string()
  .trim()
  .toLowerCase()
  .email("Please use a valid email address.")
  .refine((e) => {
    if (process.env.NEXT_PUBLIC_REQUIRE_CBS_EMAIL === "false") return true;
    return CBS_DOMAINS.some((d) => e.endsWith(`@${d}`));
  }, "Use your @columbia.edu or @gsb.columbia.edu address.");

export const submissionSchema = z
  .object({
    title: z.string().trim().min(4, "Title is too short.").max(140),
    description: z.string().trim().min(20, "Add a few sentences of context.").max(5000),
    category: z.enum(EVENT_CATEGORIES),
    proposedStart: z.coerce.date(),
    proposedEnd: z.coerce.date(),
    timezone: z.string().default("America/New_York"),
    location: z.string().trim().max(240).optional().or(z.literal("")),
    isVirtual: z.boolean().default(false),
    meetingUrl: z.string().url().optional().or(z.literal("")),
    coverImage: z.string().url().optional().or(z.literal("")),
    speakerNotes: z.string().trim().max(2000).optional().or(z.literal("")),
    submitterName: z.string().trim().min(2).max(80),
    submitterEmail: cbsEmail,
    // Honeypot — bots fill this; humans don't see it.
    website: z.string().max(0, "Spam detected.").optional().default(""),
  })
  .refine((v) => v.proposedEnd > v.proposedStart, {
    path: ["proposedEnd"],
    message: "End must be after start.",
  })
  .refine((v) => v.proposedStart.getTime() > Date.now() - 1000 * 60 * 60, {
    path: ["proposedStart"],
    message: "Start must be in the future.",
  });

export type SubmissionInput = z.infer<typeof submissionSchema>;

/** Schema for an EDITOR/ADMIN creating an event directly (no submitter info, no approval). */
export const eventCreateSchema = z
  .object({
    title: z.string().trim().min(4, "Title is too short.").max(140),
    description: z.string().trim().max(5000).optional().or(z.literal("")),
    category: z.enum(EVENT_CATEGORIES),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
    timezone: z.string().default("America/New_York"),
    location: z.string().trim().max(240).optional().or(z.literal("")),
    isVirtual: z.boolean().default(false),
    meetingUrl: z.string().url().optional().or(z.literal("")),
    coverImage: z.string().url().optional().or(z.literal("")),
    capacity: z.coerce.number().int().positive().optional(),
  })
  .refine((v) => v.endsAt > v.startsAt, {
    path: ["endsAt"],
    message: "End must be after start.",
  });

export type EventCreateInput = z.infer<typeof eventCreateSchema>;
