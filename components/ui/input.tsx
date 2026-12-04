import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

type InputProps = ComponentProps<"input"> & {
  leadingIcon?: ReactNode;
  trailing?: ReactNode;
};

export function Input({
  leadingIcon,
  trailing,
  className,
  "aria-invalid": ariaInvalid,
  ...props
}: InputProps) {
  const invalid = ariaInvalid === true || ariaInvalid === "true";

  return (
    <div
      className={cn(
        "group relative flex h-14 items-center rounded-[10px] border bg-field transition-colors",
        "focus-within:border-brand-500 focus-within:bg-surface focus-within:ring-4 focus-within:ring-brand-500/10",
        invalid
          ? "border-danger focus-within:border-danger focus-within:ring-danger/10"
          : "border-line hover:border-line-strong",
        className,
      )}
    >
      {leadingIcon ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-4 flex size-[18px] items-center justify-center"
        >
          {leadingIcon}
        </span>
      ) : null}

      <input
        aria-invalid={ariaInvalid}
        className={cn(
          "size-full rounded-[10px] bg-transparent text-base text-ink outline-none lg:text-body",
          "placeholder:text-ink-placeholder disabled:cursor-not-allowed disabled:opacity-60",
          leadingIcon ? "pl-11" : "pl-4",
          trailing ? "pr-12" : "pr-4",
        )}
        {...props}
      />

      {trailing ? (
        <span className="absolute right-3 flex items-center">{trailing}</span>
      ) : null}
    </div>
  );
}
