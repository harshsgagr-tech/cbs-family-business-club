/**
 * Simple in-memory + DB-backed rate limiter for submissions.
 * Production should swap the in-memory map for Upstash/Redis.
 */

import { db } from "@/lib/db";

const memory = new Map<string, number[]>();

export function memoryRateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const hits = (memory.get(key) ?? []).filter((t) => now - t < windowMs);
  hits.push(now);
  memory.set(key, hits);
  return { ok: hits.length <= max, count: hits.length, max };
}

/** Limits submissions per email per rolling 7 days. */
export async function submissionsPerWeek(email: string) {
  const since = new Date(Date.now() - 1000 * 60 * 60 * 24 * 7);
  return db.submission.count({
    where: { submitterEmail: email.toLowerCase(), createdAt: { gte: since } },
  });
}
