"use client";

import { EventForm, type EventFormValues } from "@/components/admin/event-form";

const EMPTY: EventFormValues = {
  title: "",
  description: "",
  category: "PANEL",
  startsAt: "",
  endsAt: "",
  isVirtual: false,
  location: "",
  meetingUrl: "",
  capacity: "",
};

export function EventCreateForm() {
  return <EventForm mode="create" initial={EMPTY} />;
}
