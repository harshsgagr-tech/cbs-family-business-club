"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function EventCancelButton({
  eventId,
  title,
  variant = "outline",
  size = "sm",
}: {
  eventId: string;
  title: string;
  variant?: "outline" | "ghost";
  size?: "sm" | "md";
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function cancel() {
    const ok = window.confirm(
      `Delete "${title}"?\n\nThis removes it from the public calendar and subscriber feeds. If Google write-back is configured, it will also delete from the club Google Calendar.`
    );
    if (!ok) return;

    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/events/${eventId}/cancel`, { method: "POST" });
      const data = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Couldn't delete event.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error — try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <Button
        type="button"
        variant={variant}
        size={size}
        disabled={busy}
        onClick={cancel}
        className="text-destructive hover:text-destructive"
      >
        <Trash2 className="h-3.5 w-3.5" />
        {busy ? "Deleting…" : "Delete"}
      </Button>
      {error && <p className="text-[11px] text-destructive">{error}</p>}
    </div>
  );
}
