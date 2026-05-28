import type { Metadata } from "next";
import Link from "next/link";
import { auth, signOut } from "@/lib/auth";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Not authorized",
  robots: { index: false },
};

export default async function NoAccessPage() {
  const session = await auth();

  return (
    <div className="container-editorial flex min-h-[70vh] items-center py-24">
      <div className="mx-auto max-w-xl">
        <p className="eyebrow text-accent">Signed in, but not an editor</p>
        <h1 className="mt-4 font-serif text-display-lg tracking-tight">
          You're on the list — just not for this room.
        </h1>
        <p className="mt-4 text-[16px] leading-relaxed text-muted-foreground">
          Editing the calendar is restricted to board members. If you should have access, ask
          a current admin to bump you to <span className="text-foreground">Editor</span>.
        </p>
        {session?.user?.email && (
          <p className="mt-2 text-[13px] text-muted-foreground">
            Signed in as <span className="text-foreground">{session.user.email}</span>.
          </p>
        )}
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button asChild>
            <Link href="/events">Back to the calendar</Link>
          </Button>
          {session?.user && (
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/" });
              }}
            >
              <Button type="submit" variant="ghost">
                Sign out
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
