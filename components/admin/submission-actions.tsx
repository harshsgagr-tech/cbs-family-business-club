"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

type Decision = "approve" | "reject" | "changes";

export function SubmissionActions({ id }: { id: string }) {
  const router = useRouter();
  const [pending, setPending] = React.useState<Decision | null>(null);
  const [showNotes, setShowNotes] = React.useState<"reject" | "changes" | null>(null);
  const [notes, setNotes] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  async function send(decision: Decision, reviewerNotes?: string) {
    setPending(decision);
    setError(null);
    try {
      const res = await fetch(`/api/submissions/${id}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, reviewerNotes }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed.");
      } else {
        router.refresh();
      }
    } catch {
      setError("Network error.");
    } finally {
      setPending(null);
      setShowNotes(null);
      setNotes("");
    }
  }

  return (
    <div className="mt-4 flex flex-wrap items-start gap-3">
      <Button
        type="button"
        variant="accent"
        size="sm"
        disabled={!!pending}
        onClick={() => send("approve")}
      >
        {pending === "approve" ? "Approving…" : "Approve & publish"}
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!!pending}
        onClick={() => setShowNotes("changes")}
      >
        Request changes
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={!!pending}
        onClick={() => setShowNotes("reject")}
        className="text-destructive hover:bg-destructive/5 hover:text-destructive"
      >
        Reject
      </Button>

      {showNotes && (
        <div className="mt-2 w-full border-t border-foreground/10 pt-4">
          <p className="eyebrow mb-2">
            {showNotes === "reject" ? "Reason for rejection" : "What needs to change?"}
          </p>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="Visible to the submitter."
          />
          <div className="mt-3 flex gap-2">
            <Button
              type="button"
              size="sm"
              variant={showNotes === "reject" ? "primary" : "accent"}
              disabled={!!pending || notes.trim().length < 3}
              onClick={() => send(showNotes === "reject" ? "reject" : "changes", notes)}
            >
              {pending ? "Sending…" : "Send"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setShowNotes(null);
                setNotes("");
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {error && <p className="w-full text-sm text-destructive">{error}</p>}
    </div>
  );
}
