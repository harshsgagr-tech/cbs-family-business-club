import { redirect } from "next/navigation";
import { requireCapability } from "@/lib/auth";
import { db } from "@/lib/db";
import { CategoryMark } from "@/components/events/category-mark";
import { SubmissionActions } from "@/components/admin/submission-actions";
import { fmtDate, fmtRange, fmtUntil } from "@/lib/format";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export const dynamic = "force-dynamic";

type SearchParams = { status?: string };

export default async function SubmissionsQueuePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await requireCapability("approveSubmissions");
  if (!session) redirect("/admin");
  const sp = await searchParams;
  const status = (sp.status ?? "PENDING").toUpperCase() as
    | "PENDING"
    | "APPROVED"
    | "REJECTED"
    | "CHANGES_REQUESTED";

  const [pending, decided] = await Promise.all([
    db.submission.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "desc" } }),
    db.submission.findMany({
      where: { status: { in: ["APPROVED", "REJECTED", "CHANGES_REQUESTED"] } },
      orderBy: { reviewedAt: "desc" },
      take: 30,
    }),
  ]);

  const view = status === "PENDING" ? pending : decided;

  return (
    <div className="container-editorial py-12 md:py-16">
      <p className="eyebrow">Queue</p>
      <h1 className="mt-3 font-serif text-display-lg tracking-tight">
        Submissions.
      </h1>

      <div className="mt-8">
        <Tabs value={status === "PENDING" ? "pending" : "decided"}>
          <TabsList>
            <TabsTrigger value="pending" asChild>
              <a href="?status=PENDING">Pending · {pending.length}</a>
            </TabsTrigger>
            <TabsTrigger value="decided" asChild>
              <a href="?status=APPROVED">Decided</a>
            </TabsTrigger>
          </TabsList>
          <TabsContent value="pending" />
          <TabsContent value="decided" />
        </Tabs>
      </div>

      <div className="mt-8">
        {view.length === 0 ? (
          <div className="border border-dashed border-foreground/15 px-6 py-20 text-center font-serif italic text-muted-foreground">
            {status === "PENDING" ? "Nothing waiting. Inbox zero." : "No decisions yet."}
          </div>
        ) : (
          <ul className="divide-y divide-foreground/10">
            {view.map((s) => (
              <li key={s.id} id={`s-${s.id}`} className="py-8">
                <div className="grid gap-6 md:grid-cols-12">
                  <div className="md:col-span-8">
                    <CategoryMark category={s.category} />
                    <h2 className="mt-3 font-serif text-2xl leading-tight tracking-tight">
                      {s.title}
                    </h2>
                    <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
                      {s.description}
                    </p>
                    {s.speakerNotes && (
                      <div className="mt-4 border-l-2 border-foreground/15 pl-4 text-[14px] text-muted-foreground">
                        <p className="eyebrow mb-1">Speaker notes</p>
                        {s.speakerNotes}
                      </div>
                    )}
                    {s.reviewerNotes && (
                      <div className="mt-4 border-l-2 border-accent pl-4 text-[14px]">
                        <p className="eyebrow mb-1 text-accent">Reviewer notes</p>
                        {s.reviewerNotes}
                      </div>
                    )}
                  </div>
                  <aside className="md:col-span-4">
                    <dl className="space-y-3 border-t border-foreground/15 pt-4 text-sm md:border-l md:border-t-0 md:pl-6 md:pt-0">
                      <Row k="Proposed">{fmtRange(s.proposedStart, s.proposedEnd)}</Row>
                      <Row k="Where">{s.isVirtual ? "Virtual" : s.location ?? "—"}</Row>
                      <Row k="Submitter">{s.submitterName}</Row>
                      <Row k="Email">
                        <a href={`mailto:${s.submitterEmail}`} className="link-underline">
                          {s.submitterEmail}
                        </a>
                      </Row>
                      <Row k="Received">{fmtDate(s.createdAt, "MMM d")} · {fmtUntil(s.createdAt)}</Row>
                      <Row k="Status">{s.status}</Row>
                    </dl>
                  </aside>
                </div>
                {s.status === "PENDING" && <SubmissionActions id={s.id} />}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="eyebrow">{k}</dt>
      <dd className="mt-1 text-foreground">{children}</dd>
    </div>
  );
}
