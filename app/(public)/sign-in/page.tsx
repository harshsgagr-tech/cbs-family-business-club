import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth, signIn, isDevAuthEnabled, isGoogleConfigured } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { DevSignInForm } from "@/components/auth/dev-sign-in-form";
import { can, normalizeRole } from "@/lib/roles";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false },
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; callbackUrl?: string }>;
}) {
  const sp = await searchParams;
  const session = await auth();
  if (session?.user) {
    const role = normalizeRole(session.user.role);
    redirect(sp.callbackUrl ?? (can(role, "viewAdmin") ? "/admin" : "/"));
  }

  const errorMessage =
    sp.error === "AccessDenied"
      ? "Sign-in is restricted to @columbia.edu / @gsb.columbia.edu accounts. Ask the board if you need to be added with a different address."
      : sp.error === "CredentialsSignin"
        ? "That email doesn't look right. Try again."
        : sp.error
          ? "Something went wrong signing in. Try again."
          : null;

  const callbackUrl = sp.callbackUrl ?? "/";

  async function devSignInAction(formData: FormData) {
    "use server";
    await signIn("dev", {
      email: formData.get("email"),
      name: formData.get("name"),
      redirectTo: callbackUrl,
    });
  }

  async function googleSignInAction() {
    "use server";
    await signIn("google", { redirectTo: callbackUrl });
  }

  return (
    <div className="container-editorial flex min-h-[80vh] items-center py-16">
      <div className="mx-auto w-full max-w-md">
        <p className="eyebrow text-accent">Members</p>
        <h1 className="mt-4 font-serif text-display-lg tracking-tight">Sign in.</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
          Editors and admins reach the dashboard automatically; everyone else gets RSVP and member features (coming soon).
        </p>

        {errorMessage && (
          <p className="mt-6 border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {errorMessage}
          </p>
        )}

        {isGoogleConfigured && (
          <form action={googleSignInAction} className="mt-8">
            <Button type="submit" size="lg" variant="primary" className="w-full">
              Continue with Google
            </Button>
          </form>
        )}

        {isGoogleConfigured && isDevAuthEnabled && (
          <div className="my-8 flex items-center gap-4 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            <span className="h-px flex-1 bg-foreground/15" />
            or
            <span className="h-px flex-1 bg-foreground/15" />
          </div>
        )}

        {isDevAuthEnabled && (
          <div className={isGoogleConfigured ? "" : "mt-8"}>
            <div className="mb-4 border border-foreground/15 bg-muted/30 px-3 py-2 text-[12px] leading-relaxed text-muted-foreground">
              <span className="font-medium text-foreground">Dev sign-in</span> — local testing only.
              Everyone starts as a Viewer; board admins are set via{" "}
              <code className="font-mono">ADMIN_EMAILS</code> in env.
            </div>
            <DevSignInForm action={devSignInAction} />
          </div>
        )}

        {!isGoogleConfigured && !isDevAuthEnabled && (
          <p className="mt-8 border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            No sign-in provider is configured. Set <code className="font-mono">GOOGLE_CLIENT_ID</code> /
            <code className="font-mono">GOOGLE_CLIENT_SECRET</code> in <code className="font-mono">.env.local</code>,
            or run in dev mode.
          </p>
        )}

        <p className="mt-8 text-[12px] leading-relaxed text-muted-foreground">
          New here? You'll start as a <span className="text-foreground">Viewer</span> — you can browse,
          subscribe to the calendar, and (soon) RSVP. An admin can promote you to{" "}
          <span className="text-foreground">Editor</span> at{" "}
          <code className="font-mono">/admin/users</code> if you should be posting events.
        </p>
      </div>
    </div>
  );
}
