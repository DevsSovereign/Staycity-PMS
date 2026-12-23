import { humanize } from "@/lib/api/labels";
import { cn } from "@/lib/utils/cn";

const tones: Record<string, string> = {
  CONFIRMED: "bg-brand-50 text-brand-600",
  PENDING: "bg-brand-50 text-brand-600",
  ENQUIRY: "bg-[#fef6e7] text-[#b45309]",
  DRAFT: "bg-[#f2f4f7] text-ink-muted",
  CHECKED_IN: "bg-success-50 text-success",
  CHECKED_OUT: "bg-[#f2f4f7] text-ink-muted",
  COMPLETED: "bg-[#f2f4f7] text-ink-muted",
  CANCELLED: "bg-[#fdecec] text-danger",
  NO_SHOW: "bg-[#fef6e7] text-[#b45309]",
};

export function StatusBadge({
  status,
  label,
}: {
  status: string;
  label?: string | null;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap",
        tones[status] ?? "bg-[#f2f4f7] text-ink-muted",
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {label || humanize(status)}
    </span>
  );
}
