"use client";

import type { ReactNode } from "react";
import { ArrowRight, Download, FileText } from "lucide-react";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { FormAlert } from "@/components/ui/form-alert";
import { Modal, ModalButton, ModalFooter } from "@/components/ui/modal";
import {
  formatDay,
  formatFullStamp,
  type HistoryEntry,
} from "@/lib/maintenance/model";
import { cn } from "@/lib/utils/cn";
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
  other: "Details",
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
  routeKey,
  onClose,
}: {
  entry: HistoryEntry;
  routeKey: string;
  onClose: () => void;
}) {
  const { icon: Icon, className } = historyIcons[entry.kind];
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
          from={<StatusPill value="IN_PROGRESS" />}
          to={<StatusPill value="RESOLVED" />}
        />
      );
      break;
    case "work-started":
      summary = (
        <Transition
          from={<StatusPill value="REPORTED" />}
          to={<StatusPill value="IN_PROGRESS" />}
        />
      );
      break;
    case "issue-reported":
      summary = <StatusPill value="REPORTED" />;
      break;
    case "block-released":
      summary = (
        <StatusChange
          from={{
            label: "Previous block status",
            node: <BlockPill status="ACTIVE" />,
          }}
          to={{
            label: "New block status",
            node: <BlockPill status="RELEASED" />,
          }}
        />
      );
      break;
    case "block-cancelled":
      summary = (
        <StatusChange
          from={{
            label: "Previous block status",
            node: <BlockPill status="SCHEDULED" />,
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
                  entry.kind === "block-activated" ? "ACTIVE" : "SCHEDULED"
                }
              />
            ),
          }}
        />
      );
      break;
    case "block-extended":
      summary = entry.blockEnd ? (
        <p className="text-center text-[13px] text-ink">
          Block now ends{" "}
          <span className="font-bold">{formatDay(entry.blockEnd)}</span>
        </p>
      ) : null;
      break;
    case "housekeeping-handoff":
      summary = (
        <StatusChange
          from={{
            label: "Maintenance block",
            node: <BlockPill status="RELEASED" />,
          }}
          to={{ label: "Room condition", node: <DirtyPill /> }}
        />
      );
      break;
  }

  if (technicianEvent) {
    summary = entry.technician ? (
      <div className="flex items-center gap-3">
        <TechnicianAvatar name={entry.technician} index={0} />
        <div>
          <p className="text-[13px] font-bold text-ink">{entry.technician}</p>
        </div>
      </div>
    ) : null;
  }

  const facts: [string, string][] = [["Updated by", entry.updatedBy ?? "—"]];
  facts.push(["Date & time", formatFullStamp(entry.at)]);
  if (!technicianEvent && entry.technician)
    facts.push(["Technician", entry.technician]);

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
          {entry.label}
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
        {note && noteLabel ? (
          <div className="rounded-lg bg-[#f2f4f7] px-3.5 py-3">
            <p className="text-xs font-bold text-ink">{noteLabel}</p>
            <p className="mt-1 text-xs text-ink-muted">{note}</p>
          </div>
        ) : null}
      </div>
      <ModalFooter className="items-center justify-between">
        {entry.issueId ? (
          <Link
            href={`/properties/${routeKey}/maintenance/issues/${entry.issueId}`}
            className={linkClasses}
          >
            View issue
            <ArrowRight className="size-4" />
          </Link>
        ) : (
          <Link
            href={`/properties/${routeKey}/maintenance/team`}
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
  onExport: () => Promise<unknown>;
}) {
  const action = useMutation({ mutationFn: onExport });
  const pending = action.isPending;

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
        <FormAlert error={action.error} />
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton
          pending={pending}
          className="sm:min-w-[148px]"
          onClick={() => action.mutate()}
        >
          <Download className="size-4" strokeWidth={2} />
          Export history
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}
