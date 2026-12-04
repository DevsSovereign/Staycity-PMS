import type { ComponentProps } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type CheckboxProps = Omit<ComponentProps<"input">, "type">;

export function Checkbox({ className, ...props }: CheckboxProps) {
  return (
    <span
      className={cn("relative inline-flex size-[18px] shrink-0", className)}
    >
      <input
        type="checkbox"
        className={cn(
          "peer size-[18px] cursor-pointer appearance-none rounded border border-line-strong bg-surface transition-colors",
          "checked:border-brand-500 checked:bg-brand-500",
          "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/15",
          "disabled:cursor-not-allowed disabled:opacity-60",
        )}
        {...props}
      />
      <Check
        aria-hidden="true"
        strokeWidth={3}
        className="pointer-events-none absolute inset-0 m-auto size-3 text-white opacity-0 peer-checked:opacity-100"
      />
    </span>
  );
}
