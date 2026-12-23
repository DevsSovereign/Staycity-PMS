"use client";

import { useId, useState } from "react";
import { ChevronDown, ListFilter } from "lucide-react";
import { Menu } from "@/components/ui/menu";
import type { ReservationSource } from "@/lib/api/reservations";
import { cn } from "@/lib/utils/cn";
import {
  PanelFooter,
  PanelHeader,
  mobilePanelClasses,
  mobileRootClasses,
  panelFieldClasses,
  panelLabelClasses,
} from "./panel";
import { toolbarButtonClasses } from "./toolbar-button";
import { useSourceOptions } from "./use-sources";

export function useFilterGroups() {
  const sources = useSourceOptions();
  return [
    {
      key: "source" as const,
      label: "Booking source",
      chipLabel: "Source",
      allLabel: "All booking sources",
      options: sources,
    },
  ];
}

export type FilterValues = { source: ReservationSource | null };

export const emptyFilters: FilterValues = { source: null };

export function countFilters(values: FilterValues) {
  return Object.values(values).filter(Boolean).length;
}

type FiltersMenuProps = {
  values: FilterValues;
  onChange: (values: FilterValues) => void;
};

export function FiltersMenu({ values, onChange }: FiltersMenuProps) {
  const activeCount = countFilters(values);
  const label = activeCount ? `Filters (${activeCount})` : "Filters";

  return (
    <Menu
      align="end"
      panelRole="dialog"
      className={mobileRootClasses}
      triggerClassName={(open) => toolbarButtonClasses(open || activeCount > 0)}
      panelClassName={cn("w-72 p-4", mobilePanelClasses)}
      trigger={
        <>
          <ListFilter className="size-4" strokeWidth={1.75} />
          {label}
        </>
      }
    >
      {(close) => (
        <FiltersPanel
          values={values}
          onApply={(next) => {
            onChange(next);
            close();
          }}
          onClose={close}
        />
      )}
    </Menu>
  );
}

type FiltersPanelProps = {
  values: FilterValues;
  onApply: (values: FilterValues) => void;
  onClose: () => void;
};

function FiltersPanel({ values, onApply, onClose }: FiltersPanelProps) {
  const [draft, setDraft] = useState(values);
  const id = useId();
  const filterGroups = useFilterGroups();

  return (
    <>
      <PanelHeader title="Filter reservations" onClose={onClose} />
      <div className="mt-4 flex flex-col gap-3">
        {filterGroups.map((group) => (
          <div key={group.key}>
            <label htmlFor={`${id}-${group.key}`} className={panelLabelClasses}>
              {group.label}
            </label>
            <div className="relative">
              <select
                id={`${id}-${group.key}`}
                value={draft[group.key] ?? ""}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    [group.key]: (e.target.value ||
                      null) as ReservationSource | null,
                  })
                }
                className={cn(
                  panelFieldClasses,
                  "cursor-pointer appearance-none pr-9 outline-none focus:border-brand-500",
                )}
              >
                <option value="">{group.allLabel}</option>
                {group.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-muted" />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-ink-muted">
        Use the tabs to filter by reservation status.
      </p>
      <PanelFooter
        secondaryLabel="Reset filters"
        onSecondary={() => setDraft(emptyFilters)}
        primaryLabel="Apply filters"
        onPrimary={() => onApply(draft)}
      />
    </>
  );
}
