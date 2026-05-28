"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EVENT_CATEGORIES, CATEGORY_META } from "@/lib/categories";

type FieldErrors = Record<string, string | undefined>;

export function SubmitForm() {
  const router = useRouter();
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [category, setCategory] = React.useState<string>("PANEL");
  const [isVirtual, setIsVirtual] = React.useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrors({});
    setServerError(null);
    setSubmitting(true);
    const form = new FormData(e.currentTarget);
    const payload = Object.fromEntries(form.entries());
    payload.category = category;
    payload.isVirtual = String(isVirtual);

    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        else setServerError(data.error ?? "Something went wrong.");
        return;
      }
      router.push("/submit/thank-you");
    } catch {
      setServerError("Network error. Try again in a moment.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-10">
      {/* Honeypot — visually hidden, bots will fill it */}
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
        <Label htmlFor="website">Website</Label>
        <Input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <Section title="The event">
        <Field label="Title" error={errors.title}>
          <Input name="title" required placeholder="A panel on succession at scale" />
        </Field>
        <Field label="Description" error={errors.description}>
          <Textarea name="description" required rows={6} placeholder="What it's about, who it's for, and why now. Markdown welcome." />
        </Field>
        <Field label="Category">
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {EVENT_CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {CATEGORY_META[c].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </Section>

      <Section title="When">
        <div className="grid gap-6 md:grid-cols-2">
          <Field label="Starts" error={errors.proposedStart}>
            <Input type="datetime-local" name="proposedStart" required />
          </Field>
          <Field label="Ends" error={errors.proposedEnd}>
            <Input type="datetime-local" name="proposedEnd" required />
          </Field>
        </div>
      </Section>

      <Section title="Where">
        <div className="mb-4 flex items-center gap-3 text-sm">
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={isVirtual}
              onChange={(e) => setIsVirtual(e.target.checked)}
              className="h-4 w-4 accent-foreground"
            />
            This is a virtual event
          </label>
        </div>
        {isVirtual ? (
          <Field label="Meeting URL" error={errors.meetingUrl}>
            <Input name="meetingUrl" type="url" placeholder="https://columbia.zoom.us/..." />
          </Field>
        ) : (
          <Field label="Location" error={errors.location}>
            <Input name="location" placeholder="Uris Hall 301, Columbia University" />
          </Field>
        )}
      </Section>

      <Section title="Speakers & notes">
        <Field label="Speaker notes (optional)" error={errors.speakerNotes}>
          <Textarea
            name="speakerNotes"
            rows={4}
            placeholder="Names, titles, affiliations. We'll create or link speaker profiles after approval."
          />
        </Field>
      </Section>

      <Section title="You">
        <div className="grid gap-6 md:grid-cols-2">
          <Field label="Your name" error={errors.submitterName}>
            <Input name="submitterName" required placeholder="First Last" />
          </Field>
          <Field label="CBS email" error={errors.submitterEmail}>
            <Input name="submitterEmail" type="email" required placeholder="you@gsb.columbia.edu" />
          </Field>
        </div>
      </Section>

      {serverError && (
        <div className="border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {serverError}
        </div>
      )}

      <div className="flex flex-col items-start gap-4 border-t border-foreground/10 pt-8 md:flex-row md:items-center md:justify-between">
        <p className="text-[13px] text-muted-foreground">
          A board member reviews submissions within 48 hours. You'll get an email either way.
        </p>
        <Button type="submit" size="lg" variant="accent" disabled={submitting}>
          {submitting ? "Submitting…" : "Submit for review"}
        </Button>
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-6 md:grid-cols-12">
      <div className="md:col-span-3">
        <h3 className="font-serif text-xl tracking-tight">{title}</h3>
      </div>
      <div className="md:col-span-9 space-y-6">{children}</div>
    </section>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <Label>{label}</Label>
      {children}
      {error && (
        <p className="mt-1.5 text-[12px] text-destructive">{error}</p>
      )}
    </div>
  );
}
