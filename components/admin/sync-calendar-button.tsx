"use client";

import * as React from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function SyncCalendarButton({ configured }: { configured: boolean }) {
  const [status, setStatus] = React.useState<"idle" | "loading" | "ok" | "error">("idle");
  const [message, setMessage] = React.useState<string | null>(null);

  async function sync() {
    if (!configured) return;
    setStatus("loading");
    setMessage(null);
    try {
      const res = await fetch("/api/calendar/sync", { method: "POST" });
      const data = (await res.json()) as { ok?: boolean; error?: string; report?: { upserted?: number } };
      if (!res.ok || !data.ok) {
        setStatus("error");
        setMessage(data.error ?? "Sync failed");
        return;
      }
      setStatus("ok");
      const n = data.report?.upserted;
      setMessage(n != null ? `Synced ${n} event${n === 1 ? "" : "s"}.` : "Sync complete.");
      window.setTimeout(() => window.location.reload(), 800);
    } catch {
      setStatus("error");
      setMessage("Network error — try again.");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!configured || status === "loading"}
        onClick={sync}
        className="w-fit"
      >
        <RefreshCw className={cn("h-4 w-4", status === "loading" && "animate-spin")} />
        {status === "loading" ? "Syncing…" : "Sync from Google now"}
      </Button>
      {message && (
        <p
          className={cn(
            "text-[12px]",
            status === "error" ? "text-destructive" : "text-muted-foreground"
          )}
        >
          {message}
        </p>
      )}
    </div>
  );
}
