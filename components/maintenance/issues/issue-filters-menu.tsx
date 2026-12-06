"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Menu } from "@/components/ui/menu";
import { SelectMenu } from "@/components/ui/select-menu";
import {
  emptyIssueFilters,
  issueFilterGroups,
  type IssueFilters,
} from "@/lib/data/maintenance-issues";
import { cn } from "@/lib/utils/cn";
import {
  PanelFooter,
  PanelHeader,
  mobilePanelClasses,
  mobileRootClasses,
} from "../../reservations/panel";
import { toolbarButtonClasses } from "../../reservations/toolbar-button";

export function countIssueFilters(filters: IssueFilters) {
  return Object.values(filters).filter((value) => value !== "all").length;
}

type IssueFiltersMenuProps = {
  value: IssueFilters;
  onChange: (value: IssueFilters) => void;
};

export function IssueFiltersMenu({ value, onChange }: IssueFiltersMenuProps) {
  const count = countIssueFilters(value);

  return (
    <Menu
      align="end"
      panelRole="dialog"
      className={mobileRootClasses}
      triggerLabel={count ? `Filters, ${count} applied` : "Filters"}
      triggerClassName={(open) => toolbarButtonClasses(open || count > 0)}
      panelClassName={cn("w-[300px] p-4", mobilePanelClasses)}
      trigger={
        <>
          <SlidersHorizontal className="size-4" strokeWidth={1.75} />
          {count ? `Filters (${count})` : "Filters"}
        </>
      }
    >
      {(close) => (
        <IssueFiltersPanel
          value={value}
          onClose={close}
          onApply={(next) => {
            onChange(next);
            close();
          }}
        />
      )}
    </Menu>
  );
}

function IssueFiltersPanel({
  value,
  onClose,
  onApply,
}: {
  value: IssueFilters;
  onClose: () => void;
  onApply: (value: IssueFilters) => void;
}) {
  const [draft, setDraft] = useState(value);

  return (
    <>
      <PanelHeader title="Filter maintenance issues" onClose={onClose} />
      <div className="mt-3 flex flex-col gap-2.5">
        {issueFilterGroups.map((group) => (
          <div key={group.key}>
            <p className="mb-1 text-xs font-semibold text-ink">{group.label}</p>
            <SelectMenu
              label={group.label}
              value={draft[group.key]}
              onChange={(next) =>
                setDraft((current) => ({ ...current, [group.key]: next }))
              }
              options={[
                { value: "all", label: group.allLabel },
                ...group.options,
              ]}
            />
          </div>
        ))}
      </div>
      <PanelFooter
        secondaryLabel="Reset filters"
        onSecondary={() => setDraft(emptyIssueFilters)}
        primaryLabel="Apply filters"
        onPrimary={() => onApply(draft)}
      />
    </>
  );
}
