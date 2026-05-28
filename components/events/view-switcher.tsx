"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const VIEWS = [
  { value: "list", label: "List" },
  { value: "month", label: "Month" },
  { value: "week", label: "Week" },
] as const;

export function ViewSwitcher({ value }: { value: string }) {
  const router = useRouter();
  const params = useSearchParams();

  function onChange(v: string) {
    const url = new URLSearchParams(params.toString());
    url.set("view", v);
    router.replace(`?${url.toString()}`, { scroll: false });
  }

  return (
    <Tabs value={value} onValueChange={onChange}>
      <TabsList>
        {VIEWS.map((v) => (
          <TabsTrigger key={v.value} value={v.value}>
            {v.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
