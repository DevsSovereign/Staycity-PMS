"use client";

import { ArrowUpDown, Check, ChevronDown } from "lucide-react";
import { Menu } from "@/components/ui/menu";
import { sortOptions } from "@/lib/data/reservations";
import { cn } from "@/lib/utils/cn";
import { mobilePanelClasses, mobileRootClasses } from "./panel";
import { toolbarButtonClasses } from "./toolbar-button";

type SortMenuProps = {
  value: string;
  onChange: (value: string) => void;
};

export function SortMenu({ value, onChange }: SortMenuProps) {
  const selected =
    sortOptions.find((option) => option.value === value) ?? sortOptions[0];

  return (
    <Menu
      align="end"
      className={mobileRootClasses}
      triggerLabel={`Sort: ${selected.label}`}
      triggerClassName={toolbarButtonClasses()}
      panelClassName={cn("w-52 p-1.5", mobilePanelClasses)}
      trigger={(open) => (
        <>
          <ArrowUpDown className="size-4" strokeWidth={1.75} />
          {selected.label}
          <ChevronDown
            className={cn(
              "size-4 text-ink-muted transition-transform",
              open && "rotate-180",
            )}
          />
        </>
      )}
    >
      {(close) => (
        <>
          <p className="px-3 pt-1.5 pb-1 text-xs text-ink-muted">Sort by</p>
          {sortOptions.map((option) => {
            const isSelected = option.value === selected.value;
            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={isSelected}
                onClick={() => {
                  onChange(option.value);
                  close();
                }}
                className={cn(
                  "flex h-10 w-full items-center rounded-md px-3 text-left text-[13px] transition-colors focus-visible:outline-none",
                  isSelected
                    ? "bg-brand-50 font-semibold text-brand-500"
                    : "text-ink hover:bg-canvas focus-visible:bg-canvas",
                )}
              >
                <span className="flex-1">{option.label}</span>
                {isSelected ? <Check className="size-4" /> : null}
              </button>
            );
          })}
        </>
      )}
    </Menu>
  );
}
