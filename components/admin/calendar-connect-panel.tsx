import type { ReactNode } from "react";
import { SubscribeButton } from "@/components/events/subscribe-button";
import { SyncCalendarButton } from "@/components/admin/sync-calendar-button";
import { subscribeLinks } from "@/lib/ics";
import { getPublicFeedUrl } from "@/lib/calendar-config";

type Props = {
  clubSyncConfigured: boolean;
  lastSyncLabel: string;
  showClubSync: boolean;
};

function PanelColumn({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col p-6 md:p-8">
      <h3 className="font-serif text-xl tracking-tight">{title}</h3>
      <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">{description}</p>
      <div className="mt-6 flex-1">{children}</div>
    </section>
  );
}

export function CalendarConnectPanel({
  clubSyncConfigured,
  lastSyncLabel,
  showClubSync,
}: Props) {
  const feedUrl = getPublicFeedUrl();
  const links = subscribeLinks(feedUrl);

  return (
    <div className="border border-foreground/10 bg-muted/15 md:grid md:grid-cols-2 md:divide-x md:divide-foreground/10">
      <PanelColumn
        title="Your calendar"
        description="Subscribe once — club events appear in the app you use every day."
      >
        <SubscribeButton feedUrl={feedUrl} links={links} layout="card" />
      </PanelColumn>

      {showClubSync && (
        <PanelColumn
          title="Club calendar"
          description="The board’s shared Google Calendar feeds this site."
        >
          <dl className="grid grid-cols-2 gap-6 border border-foreground/10 bg-background px-5 py-4">
            <div>
              <dt className="eyebrow text-muted-foreground">Integration</dt>
              <dd className="mt-1.5 text-[15px]">
                {clubSyncConfigured ? (
                  <span className="text-foreground">Active</span>
                ) : (
                  <span className="text-muted-foreground">Not configured</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="eyebrow text-muted-foreground">Last sync</dt>
              <dd className="mt-1.5 font-serif text-[15px] tabular-nums">{lastSyncLabel}</dd>
            </div>
          </dl>

          {clubSyncConfigured ? (
            <div className="mt-4">
              <SyncCalendarButton configured />
            </div>
          ) : (
            <details className="mt-4 group">
              <summary className="cursor-pointer text-[13px] text-muted-foreground transition-colors hover:text-foreground">
                Setup for tech board
              </summary>
              <p className="mt-3 text-[12px] leading-relaxed text-muted-foreground">
                Add <code className="font-mono text-foreground">GOOGLE_CALENDAR_ID</code> and{" "}
                <code className="font-mono text-foreground">GOOGLE_SERVICE_ACCOUNT_JSON</code> to{" "}
                <code className="font-mono text-foreground">.env.local</code>, then share the calendar
                with the service account email. See README for steps.
              </p>
            </details>
          )}
        </PanelColumn>
      )}
    </div>
  );
}
