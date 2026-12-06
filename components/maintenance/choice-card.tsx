import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function ChoiceCard({
  name,
  checked,
  onChange,
  icon: Icon,
  title,
  description,
  aside,
  className,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  icon?: LucideIcon;
  title: ReactNode;
  description?: ReactNode;
  aside?: ReactNode;
  className?: string;
}) {
  return (
    <label
      className={cn(
        "relative flex cursor-pointer items-center gap-3 rounded-lg border px-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-500/30",
        description ? "py-3" : "h-12",
        checked
          ? "border-brand-500 bg-brand-50"
          : "border-line bg-surface hover:border-line-strong",
        className,
      )}
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        className={cn(
          "flex size-4.5 shrink-0 items-center justify-center rounded-full border-2 bg-surface",
          checked ? "border-brand-500" : "border-line-strong",
        )}
      >
        {checked ? <span className="size-2 rounded-full bg-brand-500" /> : null}
      </span>
      {Icon ? (
        <Icon
          className="size-5 shrink-0 text-ink-muted"
          strokeWidth={1.5}
          aria-hidden="true"
        />
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold text-ink">
          {title}
        </span>
        {description ? (
          <span className="mt-0.5 block text-xs text-ink-muted">
            {description}
          </span>
        ) : null}
      </span>
      {aside}
    </label>
  );
}
