import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About",
  description: "About the Family Business Club at Columbia Business School.",
};

export default function AboutPage() {
  return (
    <div className="container-editorial pt-12 pb-32 md:pt-20">
      <header className="border-b border-foreground/10 pb-12">
        <p className="eyebrow text-accent">About</p>
        <h1 className="mt-4 max-w-3xl font-serif text-display-xl tracking-tight text-balance">
          A small, serious room for the people running family enterprises — and the people who one day will.
        </h1>
      </header>

      <section className="mt-16 grid gap-12 md:grid-cols-12">
        <aside className="md:col-span-3">
          <p className="eyebrow">Mission</p>
        </aside>
        <div className="md:col-span-9">
          <p className="font-serif text-[22px] leading-[1.45] text-balance">
            We exist to give the family-business community at Columbia Business
            School a forum that takes their work seriously — without romanticism
            and without condescension.
          </p>
          <p className="mt-8 max-w-2xl text-[16px] leading-relaxed text-muted-foreground">
            Family enterprises produce a majority of global output, employ the
            most people, and weather more cycles than any other ownership
            structure. They're also chronically under-discussed at MBA programs.
            FBC convenes panels with operating principals, hosts treks to
            family-owned firms in Europe and Asia, and runs case workshops with
            CBS faculty whose research touches succession, governance, and the
            shareholder/operator divide.
          </p>
        </div>
      </section>

      <section className="mt-20 grid gap-12 border-t border-foreground/10 pt-16 md:grid-cols-12">
        <aside className="md:col-span-3">
          <p className="eyebrow">Who we serve</p>
        </aside>
        <div className="md:col-span-9 grid gap-10 md:grid-cols-3">
          {[
            {
              title: "Next-gen members",
              body: "MBA students stepping into a family role after graduation — or considering whether to.",
            },
            {
              title: "Operators & founders",
              body: "First-generation owners building something they hope outlasts them.",
            },
            {
              title: "Alumni & friends",
              body: "Graduates and outside guests who keep showing up because the conversation is still good.",
            },
          ].map((c) => (
            <div key={c.title} className="border-t border-foreground/15 pt-5">
              <h3 className="font-serif text-xl tracking-tight">{c.title}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{c.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-20 grid gap-12 border-t border-foreground/10 pt-16 md:grid-cols-12">
        <aside className="md:col-span-3">
          <p className="eyebrow">How to join</p>
        </aside>
        <div className="md:col-span-9">
          <p className="font-serif text-[22px] leading-[1.45] text-balance">
            Membership is open to all CBS students. Sign up at the activities fair, or just show up to a meeting.
          </p>
          <div className="mt-8 flex gap-3">
            <Button asChild>
              <a href="mailto:fbc@gsb.columbia.edu">Email the board</a>
            </Button>
            <Button asChild variant="outline">
              <Link href="/events">See what's coming up</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
