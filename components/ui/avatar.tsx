import { getInitials } from "@/lib/data/current-user";
import { cn } from "@/lib/utils/cn";

export function Avatar({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-700",
        className,
      )}
    >
      {getInitials(name)}
    </span>
  );
}
