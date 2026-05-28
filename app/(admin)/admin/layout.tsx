import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signOut } from "@/lib/auth";
import { Wordmark } from "@/components/site/wordmark";
import { ThemeToggle } from "@/components/site/theme-toggle";
import { Button } from "@/components/ui/button";
import { can, ROLE_META, normalizeRole } from "@/lib/roles";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/sign-in?callbackUrl=/admin");
  }

  const role = normalizeRole(session.user.role);
  if (!can(role, "viewAdmin")) {
    // Signed in but only a VIEWER — send them to the polite gate page.
    redirect("/no-access");
  }

  const meta = ROLE_META[role];

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b border-foreground/10">
        <div className="container-editorial flex h-16 items-center justify-between">
          <div className="flex items-center gap-8">
            <Wordmark />
            <nav className="hidden items-center gap-6 md:flex">
              <Link href="/admin" className="text-[13px] text-muted-foreground transition-colors hover:text-foreground">
                Dashboard
              </Link>
              <Link href="/admin/events" className="text-[13px] text-muted-foreground transition-colors hover:text-foreground">
                Events
              </Link>
              <Link href="/admin/chat" className="text-[13px] text-muted-foreground transition-colors hover:text-foreground">
                Chat
              </Link>
              {can(role, "approveSubmissions") && (
                <Link href="/admin/submissions" className="text-[13px] text-muted-foreground transition-colors hover:text-foreground">
                  Submissions
                </Link>
              )}
              {can(role, "manageRoles") && (
                <Link href="/admin/users" className="text-[13px] text-muted-foreground transition-colors hover:text-foreground">
                  People
                </Link>
              )}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden flex-col items-end text-right md:flex">
              <span className="text-[12px] text-foreground">{session.user.email}</span>
              <span className="eyebrow text-accent">{meta.label}</span>
            </div>
            <ThemeToggle />
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/" });
              }}
            >
              <Button type="submit" variant="ghost" size="sm">
                Sign out
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
