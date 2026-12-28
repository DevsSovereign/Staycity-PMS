import { humanize } from "@/lib/api/labels";
import { cn } from "@/lib/utils/cn";
import { getInitials } from "@/lib/utils/initials";

const avatarTones = [
  "bg-brand-50 text-brand-600",
  "bg-[#fef3e6] text-[#c2620a]",
  "bg-success-50 text-[#15803d]",
  "bg-[#f1ebfd] text-[#6d3fd1]",
];

export function TechnicianAvatar({
  name,
  index,
}: {
  name: string;
  index: number;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold",
        avatarTones[index % avatarTones.length],
      )}
    >
      {getInitials(name)}
    </span>
  );
}

export function TechnicianStatusPill({ status }: { status: string }) {
  const active = status === "ACTIVE";
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap",
        active ? "bg-success-50 text-success" : "bg-[#f2f4f7] text-ink-muted",
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {humanize(status)}
    </span>
  );
}
