"use client";

import { useState } from "react";
import {
  ArrowLeftRight,
  BrushCleaning,
  CalendarClock,
  CalendarPlus,
  CircleAlert,
  CircleCheck,
  Lock,
  LockOpen,
  MessageSquare,
  Paperclip,
  SlidersHorizontal,
  TriangleAlert,
  User,
  UserMinus,
  UserPlus,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { Menu } from "@/components/ui/menu";
import { SelectMenu } from "@/components/ui/select-menu";
import {
  emptyHistoryFilters,
  type HistoryFilters,
  type HistoryKind,
} from "@/lib/data/maintenance-history";
import { cn } from "@/lib/utils/cn";
import {
  PanelFooter,
  PanelHeader,
  mobilePanelClasses,
  mobileRootClasses,
} from "../../reservations/panel";
import { toolbarButtonClasses } from "../../reservations/toolbar-button";

export const historyIcons: Record<
  HistoryKind,
  { icon: LucideIcon; className: string }
> = {
  "issue-reported": { icon: CircleAlert, className: "text-[#dd900d]" },
  "block-activated": { icon: Lock, className: "text-danger" },
  "block-scheduled": { icon: CalendarClock, className: "text-brand-500" },
  "block-extended": { icon: CalendarPlus, className: "text-danger" },
  "block-released": { icon: LockOpen, className: "text-success" },
  "block-cancelled": { icon: LockOpen, className: "text-ink-muted" },
  "technician-assigned": { icon: User, className: "text-[#7c3aed]" },
  "technician-reassigned": {
    icon: ArrowLeftRight,
    className: "text-[#7c3aed]",
  },
  "work-started": { icon: Wrench, className: "text-brand-500" },
  "progress-note": { icon: MessageSquare, className: "text-brand-500" },
  "evidence-added": { icon: Paperclip, className: "text-brand-500" },
  "conflict-flagged": { icon: TriangleAlert, className: "text-[#dd900d]" },
  "issue-resolved": { icon: CircleCheck, className: "text-success" },
  "housekeeping-handoff": { icon: BrushCleaning, className: "text-brand-500" },
  "technician-added": { icon: UserPlus, className: "text-brand-500" },
  "technician-deactivated": { icon: UserMinus, className: "text-ink-muted" },
  "technician-reactivated": { icon: UserPlus, className: "text-success" },
};

export function countHistoryFilters(filters: HistoryFilters) {
  return Object.values(filters).filter((value) => value !== "all").length;
}

export type FilterGroup = {
  key: keyof HistoryFilters;
  label: string;
  allLabel: string;
  options: { value: string; label: string }[];
};

export function HistoryFiltersMenu({
  value,
  groups,
  onChange,
}: {
  value: HistoryFilters;
  groups: FilterGroup[];
  onChange: (value: HistoryFilters) => void;
}) {
  const count = countHistoryFilters(value);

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
        <FiltersPanel
          value={value}
          groups={groups}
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

function FiltersPanel({
  value,
  groups,
  onClose,
  onApply,
}: {
  value: HistoryFilters;
  groups: FilterGroup[];
  onClose: () => void;
  onApply: (value: HistoryFilters) => void;
}) {
  const [draft, setDraft] = useState(value);

  return (
    <>
      <PanelHeader title="Filter maintenance history" onClose={onClose} />
      <div className="mt-3 flex flex-col gap-2.5">
        {groups.map((group) => (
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
        onSecondary={() => setDraft(emptyHistoryFilters)}
        primaryLabel="Apply filters"
        onPrimary={() => onApply(draft)}
      />
    </>
  );
}
