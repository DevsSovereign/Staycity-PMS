"use client";

import { useTransition, type ReactNode } from "react";
import { ArrowRight, Download, FileText } from "lucide-react";
import Link from "next/link";
import { Modal, ModalButton, ModalFooter } from "@/components/ui/modal";
import { formatDay, formatFullStamp } from "@/lib/data/issue-details";
import {
  historyLabels,
  type HistoryEntry,
} from "@/lib/data/maintenance-history";
import type { Technician } from "@/lib/data/maintenance-issues";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { StatusPill, focusRing } from "../maintenance-parts";
import {
  BlockPill,
  DirtyPill,
  InfoBox,
  Transition,
  pillBase,
} from "../details/details-parts";
import { TechnicianAvatar } from "../team/team-parts";
import { historyIcons } from "./history-parts";

const noteLabels: Partial<Record<HistoryEntry["kind"], string>> = {
  "issue-resolved": "Resolution note",
  "work-started": "Work note",
  "progress-note": "Progress note",
  "block-released": "Reason",
  "block-cancelled": "Reason",
  "block-extended": "Reason",
  "block-activated": "Note",
  "block-scheduled": "Note",
  "technician-reassigned": "Reason",
  "technician-assigned": "Note",
  "conflict-flagged": "Details",
};

const technicianNotes: Partial<Record<HistoryEntry["kind"], string>> = {
  "technician-added":
    "Technician record created and available for assignments.",
  "technician-deactivated":
    "Technician is no longer available for new maintenance assignments.",
  "technician-reactivated":
    "Technician is available for new maintenance assignments again.",
};

const linkClasses = cn(
  "inline-flex items-center gap-1.5 rounded text-[13px] font-semibold text-brand-600 hover:text-brand-700",
  focusRing,
);

function StatusChange({
  from,
  to,
}: {
  from: { label: string; node: ReactNode };
  to: { label: string; node: ReactNode };
}) {
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3 text-center">
      <div>
        <p className="text-xs text-ink-muted">{from.label}</p>
        <div className="mt-1.5">{from.node}</div>
      </div>
      <ArrowRight className="mb-1 size-4 text-ink" aria-hidden="true" />
      <div>
        <p className="text-xs text-ink-muted">{to.label}</p>
        <div className="mt-1.5">{to.node}</div>
      </div>
    </div>
  );
}

const cancelledPill = (
  <span className={cn(pillBase, "bg-[#f2f4f7] text-ink-muted")}>Cancelled</span>
);
const nonePill = (
  <span className={cn(pillBase, "bg-[#f2f4f7] text-ink-muted")}>None</span>
);

export function ActivityModal({
  entry,
  technicians,
  propertyId,
  onClose,
}: {
  entry: HistoryEntry;
  technicians: Technician[];
  propertyId: string;
  onClose: () => void;
}) {
  const { icon: Icon, className } = historyIcons[entry.kind];
  const technician = technicians.find(
    (item) => item.value === entry.technician,
  );
  const technicianEvent = entry.kind.startsWith("technician-");
  const blockEvent =
    entry.kind.startsWith("block-") || entry.kind === "housekeeping-handoff";
  const subtitle = entry.reference
    ? (blockEvent
        ? [entry.reference, entry.location]
        : [entry.reference, entry.issueTitle, entry.location]
      )
        .filter(Boolean)
        .join(" · ")
    : undefined;

  let summary: ReactNode = null;
  switch (entry.kind) {
    case "issue-resolved":
      summary = (
        <Transition
          from={<StatusPill value={entry.fromStatus ?? "in-progress"} />}
          to={<StatusPill value="resolved" />}
        />
      );
      break;
    case "work-started":
      summary = (
        <Transition
          from={<StatusPill value="reported" />}
          to={<StatusPill value="in-progress" />}
        />
      );
      break;
    case "issue-reported":
      summary = <StatusPill value="reported" />;
      break;
    case "block-released":
      summary = (
        <StatusChange
          from={{
            label: "Previous block status",
            node: <BlockPill status="active" />,
          }}
          to={{
            label: "New block status",
            node: <BlockPill status="released" />,
          }}
        />
      );
      break;
    case "block-cancelled":
      summary = (
        <StatusChange
          from={{
            label: "Previous block status",
            node: <BlockPill status="scheduled" />,
          }}
          to={{ label: "New block status", node: cancelledPill }}
        />
      );
      break;
    case "block-activated":
    case "block-scheduled":
      summary = (
        <StatusChange
          from={{ label: "Previous block status", node: nonePill }}
          to={{
            label: "New block status",
            node: (
              <BlockPill
                status={
                  entry.kind === "block-activated" ? "active" : "scheduled"
                }
              />
            ),
          }}
        />
      );
      break;
    case "block-extended":
      summary = entry.block?.end ? (
        <p className="text-center text-[13px] text-ink">
          Block now ends{" "}
          <span className="font-bold">{formatDay(entry.block.end)}</span>
        </p>
      ) : null;
      break;
    case "housekeeping-handoff":
      summary = (
        <StatusChange
          from={{
            label: "Maintenance block",
            node: <BlockPill status="released" />,
          }}
          to={{ label: "Room condition", node: <DirtyPill /> }}
        />
      );
      break;
  }

  if (technicianEvent || entry.kind === "technician-assigned") {
    summary = technician ? (
      <div className="flex items-center gap-3">
        <TechnicianAvatar
          name={technician.label}
          index={Math.max(0, technicians.indexOf(technician))}
        />
        <div>
          <p className="text-[13px] font-bold text-ink">{technician.label}</p>
          {technician.specialty ? (
            <p className="text-xs text-ink-muted">{technician.specialty}</p>
          ) : null}
        </div>
      </div>
    ) : null;
  }

  const facts: [string, string][] = [["Updated by", entry.updatedBy]];
  if (entry.triggeredBy) facts.push(["Triggered by", entry.triggeredBy]);
  facts.push(["Date & time", formatFullStamp(entry.at)]);
  if (!technicianEvent && technician && entry.kind !== "technician-assigned")
    facts.push(["Technician", technician.label]);

  const note =
    entry.kind === "housekeeping-handoff"
      ? `${entry.location} was returned to Housekeeping as Dirty. It must be made Ready before guest assignment.`
      : entry.note;
  const noteLabel =
    entry.kind === "housekeeping-handoff" ? "Details" : noteLabels[entry.kind];

  return (
    <Modal
      onClose={onClose}
      title="Maintenance activity"
      description={subtitle}
    >
      <div className="flex flex-col gap-4 border-t border-line pt-4">
        <p className="flex items-center gap-2.5 text-xl font-bold text-ink">
          <Icon
            className={cn("size-6 shrink-0", className)}
            strokeWidth={1.75}
            aria-hidden="true"
          />
          {historyLabels[entry.kind]}
        </p>
        {summary ? (
          <InfoBox tone="info" className="justify-center [&>div]:flex-none">
            {summary}
          </InfoBox>
        ) : null}
        <dl className="grid grid-cols-[110px_minmax(0,1fr)] gap-x-4 gap-y-2 border-t border-line pt-4 text-[13px]">
          {facts.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-ink-muted">{label}</dt>
              <dd className="font-semibold text-ink">{value}</dd>
            </div>
          ))}
        </dl>
        {technicianNotes[entry.kind] ? (
          <p className="rounded-lg bg-[#fef3e6] px-3.5 py-3 text-xs text-ink">
            {technicianNotes[entry.kind]}
          </p>
        ) : note && noteLabel ? (
          <div className="rounded-lg bg-[#f2f4f7] px-3.5 py-3">
            <p className="text-xs font-bold text-ink">{noteLabel}</p>
            <p className="mt-1 text-xs text-ink-muted">{note}</p>
          </div>
        ) : null}
      </div>
      <ModalFooter className="items-center justify-between">
        {entry.reference ? (
          <Link
            href={`/properties/${propertyId}/maintenance/issues/${entry.reference}`}
            className={linkClasses}
          >
            View issue
            <ArrowRight className="size-4" />
          </Link>
        ) : (
          <Link
            href={`/properties/${propertyId}/maintenance/team`}
            className={linkClasses}
          >
            View maintenance team
            <ArrowRight className="size-4" />
          </Link>
        )}
        <ModalButton tone="secondary" onClick={onClose}>
          Close
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

export function ExportHistoryModal({
  scope,
  count,
  onClose,
  onExport,
}: {
  scope: [string, string][];
  count: number;
  onClose: () => void;
  onExport: () => void;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      title="Export maintenance history"
      description="Download maintenance activities matching your selected filters."
    >
      <div className="flex flex-col gap-3 border-t border-line pt-4">
        <div className="rounded-lg bg-brand-50 px-4 py-3.5">
          <p className="text-[15px] font-bold text-ink">Export scope</p>
          <dl className="mt-2 divide-y divide-brand-500/10 text-[13px]">
            {scope.map(([label, value]) => (
              <div key={label} className="grid grid-cols-[130px_1fr] py-1.5">
                <dt className="text-ink-muted">{label}</dt>
                <dd className="text-ink">{value}</dd>
              </div>
            ))}
            <div className="grid grid-cols-[130px_1fr] py-1.5 font-bold text-ink">
              <dt>Records to export</dt>
              <dd>
                {count} {count === 1 ? "activity" : "activities"}
              </dd>
            </div>
          </dl>
        </div>
        <div className="flex items-center gap-3 rounded-lg border border-line px-4 py-3 text-[13px]">
          <FileText className="size-4 text-ink-muted" strokeWidth={1.75} />
          <span className="flex-1 font-semibold text-ink">File format</span>
          <span className="text-ink">CSV (.csv)</span>
        </div>
        <p className="text-xs text-ink-muted">
          The export includes all matching records, not just the current page.
        </p>
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton
          pending={pending}
          className="sm:min-w-[148px]"
          onClick={() =>
            startTransition(async () => {
              await wait(800);
              onExport();
            })
          }
        >
          <Download className="size-4" strokeWidth={2} />
          Export history
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}
