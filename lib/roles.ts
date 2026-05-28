/**
 * Single source of truth for who can do what.
 *
 * All permission checks in the app go through `can()` so the policy lives in
 * one place. Routes/UI never compare role strings directly.
 */

export const ROLES = ["VIEWER", "EDITOR", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

const RANK: Record<Role, number> = { VIEWER: 1, EDITOR: 2, ADMIN: 3 };

export function isRole(v: unknown): v is Role {
  return typeof v === "string" && (ROLES as readonly string[]).includes(v);
}

export function normalizeRole(v: unknown): Role {
  return isRole(v) ? v : "VIEWER";
}

/** Returns true if `role` is at least as privileged as `min`. */
export function atLeast(role: Role | string | null | undefined, min: Role): boolean {
  const r = normalizeRole(role);
  return RANK[r] >= RANK[min];
}

export const ROLE_META: Record<Role, { label: string; description: string }> = {
  VIEWER: {
    label: "Viewer",
    description: "Browse the calendar, subscribe, RSVP. Can submit events for approval like any guest.",
  },
  EDITOR: {
    label: "Editor",
    description: "Everything a viewer can do, plus create and edit events directly (no approval needed).",
  },
  ADMIN: {
    label: "Admin",
    description: "Full access — approve submissions, manage roles, manage everything.",
  },
};

export type Capability =
  | "viewAdmin"
  | "createEvent"
  | "editEvent"
  | "deleteEvent"
  | "approveSubmissions"
  | "manageRoles";

const POLICY: Record<Capability, Role> = {
  viewAdmin: "EDITOR",
  createEvent: "EDITOR",
  editEvent: "EDITOR",
  deleteEvent: "EDITOR",
  approveSubmissions: "ADMIN",
  manageRoles: "ADMIN",
};

export function can(role: Role | string | null | undefined, capability: Capability): boolean {
  return atLeast(role, POLICY[capability]);
}
