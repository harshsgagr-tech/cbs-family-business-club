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
import {
  EVENT_CATEGORIES,
  CATEGORY_META,
  categoryFromString,
  type EventCategory,
} from "@/lib/categories";

type FieldErrors = Record<string, string | undefined>;

export type EventFormValues = {
  id?: string;
  title: string;
  description: string;
  category: string;
  startsAt: string;
  endsAt: string;
  isVirtual: boolean;
  location: string;
  meetingUrl: string;
  capacity: string;
};

type Props = {
  mode: "create" | "edit";
  initial: EventFormValues;
};

export function EventForm({ mode, initial }: Props) {
  const router = useRouter();
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [category, setCategory] = React.useState<EventCategory>(() =>
    categoryFromString(initial.category)
  );
  const [isVirtual, setIsVirtual] = React.useState(initial.isVirtual);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrors({});
    setServerError(null);
    setSubmitting(true);
    const form = new FormData(e.currentTarget);
    const payload: Record<string, unknown> = Object.fromEntries(form.entries());
    payload.category = category;
    payload.isVirtual = isVirtual;
    if (!payload.capacity) delete payload.capacity;

    const url = mode === "edit" && initial.id ? `/api/events/${initial.id}` : "/api/events";
    const method = mode === "edit" ? "PATCH" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        else setServerError(data.error ?? "Something went wrong.");
        return;
      }
      router.push(`/events/${data.slug}`);
      router.refresh();
    } catch {
      setServerError("Network error. Try again in a moment.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-10">
      <Section title="The event">
        <Field label="Title" error={errors.title}>
          <Input name="title" required defaultValue={initial.title} placeholder="A panel on succession at scale" />
        </Field>
        <Field label="Description" error={errors.description}>
          <Textarea
            name="description"
            rows={6}
            defaultValue={initial.description}
            placeholder="What it's about, who it's for, and why now. Markdown welcome."
          />
        </Field>
        <Field label="Category">
          <Select value={category} onValueChange={(v) => setCategory(v as EventCategory)}>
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
          <Field label="Starts" error={errors.startsAt}>
            <Input type="datetime-local" name="startsAt" required defaultValue={initial.startsAt} />
          </Field>
          <Field label="Ends" error={errors.endsAt}>
            <Input type="datetime-local" name="endsAt" required defaultValue={initial.endsAt} />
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
            <Input
              name="meetingUrl"
              type="url"
              defaultValue={initial.meetingUrl}
              placeholder="https://columbia.zoom.us/..."
            />
          </Field>
        ) : (
          <Field label="Location" error={errors.location}>
            <Input
              name="location"
              defaultValue={initial.location}
              placeholder="Uris Hall 301, Columbia University"
            />
          </Field>
        )}
      </Section>

      <Section title="Capacity (optional)">
        <Field label="Max attendees" error={errors.capacity}>
          <Input
            name="capacity"
            type="number"
            min={1}
            defaultValue={initial.capacity}
            placeholder="Leave blank for unlimited"
          />
        </Field>
      </Section>

      {serverError && (
        <div className="border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {serverError}
        </div>
      )}

      <div className="flex flex-col items-start gap-4 border-t border-foreground/10 pt-8 md:flex-row md:items-center md:justify-between">
        <p className="text-[13px] text-muted-foreground">
          {mode === "edit"
            ? "Saves to the public calendar. Updates Google Calendar when write-back is configured."
            : "Publishes immediately. Pushes to the club's Google Calendar (stubbed until write-back is wired)."}
        </p>
        <Button type="submit" size="lg" variant="accent" disabled={submitting}>
          {submitting
            ? mode === "edit"
              ? "Saving…"
              : "Publishing…"
            : mode === "edit"
              ? "Save changes"
              : "Publish event"}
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

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <Label>{label}</Label>
      {children}
      {error && <p className="mt-1.5 text-[12px] text-destructive">{error}</p>}
    </div>
  );
}
