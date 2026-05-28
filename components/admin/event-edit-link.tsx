import Link from "next/link";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";

export function EventEditLink({
  eventId,
  size = "sm",
}: {
  eventId: string;
  size?: "sm" | "md";
}) {
  return (
    <Button asChild variant="outline" size={size}>
      <Link href={`/admin/events/${eventId}/edit`}>
        <Pencil className="h-3.5 w-3.5" />
        Edit
      </Link>
    </Button>
  );
}
