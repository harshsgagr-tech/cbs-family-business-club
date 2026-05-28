import type { Metadata } from "next";
import { SubmitForm } from "@/components/submit/submit-form";

export const metadata: Metadata = {
  title: "Submit an event",
  description: "Propose a panel, mixer, workshop, or speaker for the CBS Family Business Club calendar.",
};

export default function SubmitPage() {
  return (
    <div className="container-editorial pt-12 pb-32 md:pt-20">
      <header className="border-b border-foreground/10 pb-12">
        <div className="grid items-end gap-6 md:grid-cols-12">
          <div className="md:col-span-8">
            <p className="eyebrow text-accent">Propose</p>
            <h1 className="mt-4 font-serif text-display-xl tracking-tight text-balance">
              Bring something to the calendar.
            </h1>
          </div>
          <div className="md:col-span-4">
            <p className="text-[15px] leading-relaxed text-muted-foreground">
              Members, alumni, and the merely interested can all propose an event.
              We'll publish it once a board member reviews and approves.
            </p>
          </div>
        </div>
      </header>
      <div className="mt-12 md:mt-16">
        <SubmitForm />
      </div>
    </div>
  );
}
