"use client";

import type { ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Menu } from "./menu";

type SelectOption = { value: string; label: string };

type SelectMenuProps = {
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  renderOption?: (option: SelectOption) => ReactNode;
  renderValue?: (option: SelectOption) => ReactNode;
  className?: string;
  panelClassName?: string;
  align?: "start" | "end";
  floating?: boolean;
};

export function SelectMenu({
  label,
  value,
  options,
  onChange,
  placeholder,
  renderOption = (option) => option.label,
  renderValue = renderOption,
  className,
  panelClassName,
  align,
  floating = false,
}: SelectMenuProps) {
  const selected = options.find((option) => option.value === value);

  return (
    <Menu
      className={cn("w-full", className)}
      triggerLabel={`${label}: ${selected?.label ?? placeholder ?? ""}`}
      triggerClassName={(open) =>
        cn(
          "flex h-9 w-full items-center justify-between gap-2 rounded-lg border bg-surface px-3 text-left text-[13px] text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30",
          open ? "border-brand-500" : "border-line hover:border-line-strong",
        )
      }
      align={align}
      floating={floating}
      matchTriggerWidth={floating}
      panelClassName={cn(
        "z-40 mt-1 max-h-72 min-w-0 overflow-y-auto p-0",
        !floating && "w-full",
        panelClassName,
      )}
      trigger={(open) => (
        <>
          <span className={cn("truncate", !selected && "text-ink-placeholder")}>
            {selected ? renderValue(selected) : placeholder}
          </span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-ink-muted transition-transform",
              open && "rotate-180",
            )}
          />
        </>
      )}
    >
      {(close) => (
        <ul className="divide-y divide-line">
          {options.map((option) => {
            const active = option.value === value;
            return (
              <li key={option.value}>
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => {
                    onChange(option.value);
                    close();
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[13px] transition-colors focus-visible:bg-canvas focus-visible:outline-none",
                    active
                      ? "bg-brand-50 text-ink"
                      : "text-ink hover:bg-canvas",
                  )}
                >
                  {renderOption(option)}
                  {active ? (
                    <Check className="size-4 shrink-0 text-brand-500" />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Menu>
  );
}
