import {
  reservationTabs,
  type ReservationStatus,
} from "@/lib/data/reservations";
import { cn } from "@/lib/utils/cn";

const tones: Record<ReservationStatus, string> = {
  confirmed: "bg-brand-50 text-brand-600",
  "checked-in": "bg-success-50 text-success",
  "checked-out": "bg-[#f2f4f7] text-ink-muted",
  cancelled: "bg-[#fdecec] text-danger",
  "no-show": "bg-[#fef6e7] text-[#b45309]",
};

export function StatusBadge({ status }: { status: ReservationStatus }) {
  const label = reservationTabs.find((tab) => tab.id === status)?.label;

  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap",
        tones[status],
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {label}
    </span>
  );
}
