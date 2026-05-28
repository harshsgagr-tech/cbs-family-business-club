import NextAuth, { type DefaultSession } from "next-auth";
import type { Provider } from "next-auth/providers";
import { PrismaAdapter } from "@auth/prisma-adapter";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { db } from "@/lib/db";
import { atLeast, normalizeRole, type Role, type Capability, can, ROLES } from "@/lib/roles";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Role;
    } & DefaultSession["user"];
  }

  interface User {
    role?: string;
  }
}

function getAdminAllowlist(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return getAdminAllowlist().includes(email.toLowerCase());
}

/**
 * Optional sign-in domain gate. When NEXT_PUBLIC_REQUIRE_CBS_EMAIL=true (the
 * default), only @columbia.edu / @gsb.columbia.edu accounts can sign in via
 * Google. The admin allowlist always passes regardless.
 */
function isGoogleSignInAllowed(email?: string | null): boolean {
  if (!email) return false;
  if (isAdminEmail(email)) return true;
  if (process.env.NEXT_PUBLIC_REQUIRE_CBS_EMAIL === "false") return true;
  const lower = email.toLowerCase();
  return lower.endsWith("@columbia.edu") || lower.endsWith("@gsb.columbia.edu");
}

/** Dev-only credentials sign-in. Disabled in production unless DEV_AUTH=true. */
export const isDevAuthEnabled =
  process.env.NODE_ENV !== "production" || process.env.DEV_AUTH === "true";

/** Whether the Google OAuth provider is configured. Drives sign-in page UI. */
export const isGoogleConfigured = Boolean(
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
);

const providers: Provider[] = [];

if (isGoogleConfigured) {
  providers.push(
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      authorization: { params: { prompt: "select_account" } },
    })
  );
}

if (isDevAuthEnabled) {
  providers.push(
    Credentials({
      id: "dev",
      name: "Dev sign-in",
      credentials: {
        email: { label: "Email", type: "email" },
        name: { label: "Display name", type: "text" },
      },
      async authorize(input) {
        const emailRaw = String(input?.email ?? "").trim().toLowerCase();
        if (!emailRaw || !emailRaw.includes("@")) return null;

        const name =
          String(input?.name ?? "").trim() || emailRaw.split("@")[0].replace(/[._-]+/g, " ");
        const bootstrapAdmin = isAdminEmail(emailRaw);

        const existing = await db.user.findUnique({ where: { email: emailRaw } });
        const role = bootstrapAdmin
          ? "ADMIN"
          : existing
            ? existing.role
            : "VIEWER";

        const user = await db.user.upsert({
          where: { email: emailRaw },
          create: { email: emailRaw, name, role },
          update: {
            name,
            ...(bootstrapAdmin ? { role: "ADMIN" as const } : {}),
          },
        });

        const sessionRole = bootstrapAdmin ? "ADMIN" : normalizeRole(user.role);

        return {
          id: user.id,
          email: user.email,
          name: user.name ?? undefined,
          role: sessionRole,
        };
      },
    })
  );
}

export const { auth, handlers, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(db),
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/sign-in" },
  providers,
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        if (!isGoogleSignInAllowed(user.email)) return false;
        if (user.email && isAdminEmail(user.email)) {
          await db.user
            .update({
              where: { email: user.email.toLowerCase() },
              data: { role: "ADMIN" },
            })
            .catch(() => {});
        }
        return true;
      }
      // Credentials provider already validated in authorize().
      return true;
    },
    async jwt({ token, user }) {
      // On sign-in, copy id+role into the token.
      if (user) {
        token.id = (user as { id?: string }).id ?? token.id;
        token.role = (user as { role?: string }).role ?? token.role;
        if (user.email) token.email = user.email;
      }
      // Refresh role on every request so promotions/demotions take effect
      // without a re-login. Small cost; correctness is worth it.
      if (token.email) {
        const dbUser = await db.user.findUnique({
          where: { email: String(token.email).toLowerCase() },
          select: { id: true, role: true },
        });
        if (dbUser) {
          token.id = dbUser.id;
          token.role = isAdminEmail(String(token.email)) ? "ADMIN" : dbUser.role;
        }
      }
      return token;
    },
    async session({ session, token }) {
      session.user.id = String(token.id ?? "");
      session.user.role = normalizeRole(token.role);
      if (token.email) session.user.email = String(token.email);
      return session;
    },
  },
});

/** Server helper for guarding pages and API routes by role. */
export async function requireRole(min: Role) {
  const session = await auth();
  if (!session?.user || !atLeast(session.user.role, min)) return null;
  return session;
}

export async function requireCapability(capability: Capability) {
  const session = await auth();
  if (!session?.user || !can(session.user.role, capability)) return null;
  return session;
}

/** Legacy alias — admin-only. */
export const requireAdmin = () => requireRole("ADMIN");

export { ROLES };
