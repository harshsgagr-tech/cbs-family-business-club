"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { ROLES, ROLE_META, type Role } from "@/lib/roles";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export function RoleSelect({
  userId,
  current,
  disabled,
  disabledReason,
}: {
  userId: string;
  current: Role;
  disabled?: boolean;
  disabledReason?: string;
}) {
  const router = useRouter();
  const [value, setValue] = React.useState<Role>(current);
  const [state, setState] = React.useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = React.useState<string | null>(null);

  async function onChange(next: string) {
    const role = next as Role;
    if (role === value) return;
    const prev = value;
    setValue(role);
    setState("saving");
    setError(null);
    try {
      const res = await fetch(`/api/users/${userId}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setValue(prev);
        setState("error");
        setError(data.error ?? "Failed to update.");
        return;
      }
      setState("saved");
      setTimeout(() => setState("idle"), 1500);
      router.refresh();
    } catch {
      setValue(prev);
      setState("error");
      setError("Network error.");
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        <Select value={value} onValueChange={onChange} disabled={disabled || state === "saving"}>
          <SelectTrigger className="h-9 w-[140px] border border-foreground/15 px-3">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ROLES.map((r) => (
              <SelectItem key={r} value={r}>
                {ROLE_META[r].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span
          className={cn(
            "inline-flex h-4 w-4 items-center justify-center text-accent transition-opacity",
            state === "saved" ? "opacity-100" : "opacity-0"
          )}
          aria-hidden
        >
          <Check className="h-4 w-4" />
        </span>
      </div>
      {disabled && disabledReason && (
        <p className="text-[11px] italic text-muted-foreground">{disabledReason}</p>
      )}
      {error && <p className="text-[11px] text-destructive">{error}</p>}
    </div>
  );
}
