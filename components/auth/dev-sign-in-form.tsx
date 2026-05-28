"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function DevSignInForm({
  action,
  defaultEmail = "",
}: {
  action: (formData: FormData) => Promise<void>;
  defaultEmail?: string;
}) {
  const [submitting, setSubmitting] = React.useState(false);

  return (
    <form
      action={async (fd) => {
        setSubmitting(true);
        try {
          await action(fd);
        } finally {
          setSubmitting(false);
        }
      }}
      className="space-y-5"
    >
      <div>
        <Label htmlFor="dev-email">Email</Label>
        <Input
          id="dev-email"
          name="email"
          type="email"
          required
          defaultValue={defaultEmail}
          placeholder="you@gsb.columbia.edu"
        />
      </div>
      <div>
        <Label htmlFor="dev-name">Display name (optional)</Label>
        <Input id="dev-name" name="name" type="text" placeholder="Your name" />
      </div>
      <Button type="submit" size="md" variant="primary" disabled={submitting} className="w-full">
        {submitting ? "Signing in…" : "Sign in (dev)"}
      </Button>
    </form>
  );
}
