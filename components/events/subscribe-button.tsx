"use client";

import * as React from "react";
import { Check, Copy, Link2, Rss, Unlink } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  CALENDAR_SUBSCRIPTION_KEY,
  PROVIDER_LABELS,
  parseSubscription,
  type CalendarProvider,
  type CalendarSubscriptionState,
} from "@/lib/calendar-subscription";

type Props = {
  feedUrl: string;
  links: {
    google: string;
    apple: string;
    outlook: string;
    outlook365: string;
  };
  variant?: "primary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  className?: string;
  label?: string;
  /** Compact status card for admin dashboard. */
  layout?: "default" | "card";
};

export function SubscribeButton({
  feedUrl,
  links,
  variant = "outline",
  size = "md",
  className,
  label = "Subscribe to calendar",
  layout = "default",
}: Props) {
  const [copied, setCopied] = React.useState(false);
  const [subscription, setSubscription] = React.useState<CalendarSubscriptionState | null>(null);
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    setSubscription(parseSubscription(localStorage.getItem(CALENDAR_SUBSCRIPTION_KEY)));
  }, []);

  function markConnected(provider: CalendarProvider) {
    const next: CalendarSubscriptionState = {
      connected: true,
      provider,
      providerLabel: PROVIDER_LABELS[provider],
      connectedAt: new Date().toISOString(),
      feedUrl,
    };
    localStorage.setItem(CALENDAR_SUBSCRIPTION_KEY, JSON.stringify(next));
    setSubscription(next);
  }

  function disconnect() {
    const ok = window.confirm(
      "Disconnect on this device?\n\nTo stop events in your calendar app, also remove the club feed in that app’s settings."
    );
    if (!ok) return;
    localStorage.removeItem(CALENDAR_SUBSCRIPTION_KEY);
    setSubscription(null);
    setOpen(false);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(feedUrl);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = feedUrl;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    markConnected("ical");
    setTimeout(() => setCopied(false), 1800);
  }

  const connected = Boolean(subscription?.connected);
  const connectedLabel = subscription?.providerLabel ?? "Your calendar";

  const dialog = (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <p className="eyebrow text-accent">Calendar feed</p>
          <DialogTitle>
            {connected ? "Manage subscription" : "Add to your calendar"}
          </DialogTitle>
          <DialogDescription>
            {connected
              ? `Linked via ${connectedLabel}. Events update when your app refreshes the feed.`
              : "Choose your calendar app. One-time setup — then club events sync automatically."}
          </DialogDescription>
        </DialogHeader>

        {!connected && (
          <div className="grid gap-2">
            <SubscribeLink
              href={links.google}
              label="Google Calendar"
              onConnect={() => markConnected("google")}
            />
            <SubscribeLink
              href={links.apple}
              label="Apple Calendar"
              onConnect={() => markConnected("apple")}
            />
            <SubscribeLink
              href={links.outlook}
              label="Outlook"
              onConnect={() => markConnected("outlook")}
            />
            <SubscribeLink
              href={links.outlook365}
              label="Outlook 365"
              onConnect={() => markConnected("outlook365")}
            />
          </div>
        )}

        <div>
          <p className="eyebrow mb-2">Feed URL</p>
          <div className="flex items-center gap-2 border border-foreground/15 bg-muted/30 px-3 py-2">
            <code className="flex-1 truncate font-mono text-[12px] text-muted-foreground">
              {feedUrl}
            </code>
            <button
              type="button"
              onClick={copy}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 px-2 text-[12px]",
                copied ? "text-accent" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </div>

        {!connected && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => {
              markConnected("other");
              setOpen(false);
            }}
          >
            <Link2 className="h-4 w-4" />
            I&apos;ve already added it
          </Button>
        )}

        {connected && (
          <Button type="button" variant="outline" size="sm" className="w-full" onClick={disconnect}>
            <Unlink className="h-4 w-4" />
            Disconnect on this device
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );

  if (layout === "card") {
    return (
      <>
        <div
          className={cn(
            "flex items-center justify-between gap-4 border px-5 py-4",
            connected ? "border-accent/30 bg-accent/5" : "border-foreground/10 bg-background"
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            {connected ? (
              <Check className="h-5 w-5 shrink-0 text-accent" />
            ) : (
              <Rss className="h-5 w-5 shrink-0 text-muted-foreground" />
            )}
            <div className="min-w-0">
              <p className="text-[15px] font-medium leading-tight">
                {connected ? "Connected" : "Not connected"}
              </p>
              <p className="truncate text-[13px] text-muted-foreground">
                {connected ? connectedLabel : "Google · Apple · Outlook"}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {connected ? (
              <>
                <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(true)}>
                  Manage
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={disconnect}>
                  Disconnect
                </Button>
              </>
            ) : (
              <Button type="button" variant="accent" size="sm" onClick={() => setOpen(true)}>
                Connect
              </Button>
            )}
          </div>
        </div>
        {dialog}
      </>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant={connected ? "outline" : variant}
        size={size}
        className={cn(connected && "border-accent/40 text-accent", className)}
        onClick={() => setOpen(true)}
      >
        {connected ? <Check className="h-4 w-4" /> : <Rss className="h-4 w-4" />}
        {connected ? "Calendar connected" : label}
      </Button>
      {connected && (
        <Button type="button" variant="ghost" size={size} onClick={disconnect}>
          <Unlink className="h-4 w-4" />
          Disconnect
        </Button>
      )}
      {dialog}
    </div>
  );
}

function SubscribeLink({
  href,
  label,
  onConnect,
}: {
  href: string;
  label: string;
  onConnect: () => void;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      onClick={onConnect}
      className="flex items-center justify-between border border-foreground/10 px-4 py-3 text-[15px] transition-colors hover:border-foreground hover:bg-foreground hover:text-background"
    >
      {label}
      <span className="text-[11px] uppercase tracking-[0.14em] opacity-60">Open</span>
    </a>
  );
}
