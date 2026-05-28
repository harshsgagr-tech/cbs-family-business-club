import { CATEGORY_META, categoryFromString } from "@/lib/categories";
import { cn } from "@/lib/utils";

export function CategoryMark({
  category,
  className,
  showLabel = true,
}: {
  category: string;
  className?: string;
  showLabel?: boolean;
}) {
  const meta = CATEGORY_META[categoryFromString(category)];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em]",
        meta.tokenClass,
        className
      )}
    >
      <span className={cn("inline-block h-1.5 w-1.5 rounded-full", meta.dotClass)} />
      {showLabel && meta.label}
    </span>
  );
}
