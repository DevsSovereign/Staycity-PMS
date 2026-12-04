import { cn } from "@/lib/utils/cn";

export function toolbarButtonClasses(active = false) {
  return cn(
    "flex h-10 items-center gap-2 rounded-lg border bg-surface px-3 text-[13px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30",
    active
      ? "border-brand-500/40 bg-brand-50 text-brand-500"
      : "border-line text-ink hover:border-line-strong",
  );
}
