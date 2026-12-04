import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type BadgeTone = "brand" | "warning" | "success";

const tones: Record<BadgeTone, { badge: string; icon: string }> = {
  brand: {
    badge: "border-brand-100 bg-brand-50 text-ink",
    icon: "text-brand-500",
  },
  warning: {
    badge: "border-amber-200 bg-amber-50 text-amber-800",
    icon: "text-amber-600",
  },
  success: {
    badge: "border-green-200 bg-green-50 text-green-800",
    icon: "text-green-600",
  },
};

type BadgeProps = {
  tone: BadgeTone;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
};

export function Badge({ tone, icon: Icon, children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-[13px] whitespace-nowrap",
        tones[tone].badge,
        className,
      )}
    >
      {Icon ? (
        <Icon
          className={cn("size-4", tones[tone].icon)}
          strokeWidth={1.75}
          aria-hidden="true"
        />
      ) : null}
      {children}
    </span>
  );
}
