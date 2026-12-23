"use client";

import { useId, useState } from "react";
import { Search } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { FormAlert } from "@/components/ui/form-alert";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalFieldClasses,
  modalLabelClasses,
} from "@/components/ui/modal";
import { humanize } from "@/lib/api/labels";
import type { IssueRecord, RosterMember } from "@/lib/api/operations";
import { statusLabels } from "@/lib/maintenance/model";
import { cn } from "@/lib/utils/cn";
import { ChoiceCard } from "../choice-card";
import { issueSubtitle } from "./issue-modals";

type AssignModalProps = {
  detail: IssueRecord;
  technicians: RosterMember[];
  openCounts: Record<string, number>;
  onClose: () => void;
  onConfirm: (value: {
    technician: string;
    reason: string;
  }) => Promise<unknown>;
};

const rolesOf = (member: RosterMember) =>
  member.roles.map((role) => humanize(role)).join(", ");

const issuesLabel = (count: number) =>
  `${count} open ${count === 1 ? "issue" : "issues"}`;

export function AssignModal({
  detail,
  technicians,
  openCounts,
  onClose,
  onConfirm,
}: AssignModalProps) {
  const id = useId();
  const current = technicians.find(
    (item) => item.staffIdentityId === detail.technicianId,
  );
  const reassign = Boolean(detail.technicianId);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState("");
  const [reason, setReason] = useState("");
  const action = useMutation({ mutationFn: onConfirm });
  const pending = action.isPending;

  const term = search.trim().toLowerCase();
  const options = technicians.filter(
    (item) =>
      item.assignable &&
      item.staffIdentityId !== detail.technicianId &&
      (!term ||
        item.fullName.toLowerCase().includes(term) ||
        rolesOf(item).toLowerCase().includes(term)),
  );

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      title={reassign ? "Reassign technician" : "Assign technician"}
      description={issueSubtitle(detail)}
    >
      <div className="flex flex-col gap-3.5 border-t border-line pt-4">
        {reassign ? (
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-[#eef2f7] px-3.5 py-2.5 text-[13px] text-ink">
            <span className="text-xs text-ink-muted">Current technician</span>
            <span>
              <span className="font-bold">
                {current?.fullName ?? detail.technicianName}
              </span>
              {current ? ` · ${rolesOf(current)}` : null}
            </span>
          </p>
        ) : null}
        <p className="text-[13px] text-ink">
          {reassign
            ? "Choose another technician based on their current workload."
            : "Choose a technician based on their current workload."}
        </p>
        <label className="flex h-10 items-center gap-2 rounded-lg border border-line px-3 transition-colors focus-within:border-brand-500">
          <Search
            className="size-4 shrink-0 text-ink-muted"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search technicians"
            aria-label="Search technicians"
            className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-placeholder [&::-webkit-search-cancel-button]:hidden"
          />
        </label>
        <div
          role="radiogroup"
          aria-label="Technicians"
          className="flex max-h-64 flex-col gap-2.5 overflow-y-auto"
        >
          {options.length ? (
            options.map((item) => (
              <ChoiceCard
                key={item.staffIdentityId}
                name={`${id}-technician`}
                checked={selected === item.staffIdentityId}
                onChange={() => setSelected(item.staffIdentityId)}
                title={
                  reassign ? (
                    <>
                      {item.fullName}
                      <span className="font-normal text-ink-muted">
                        {" "}
                        · {rolesOf(item)}
                      </span>
                    </>
                  ) : (
                    item.fullName
                  )
                }
                description={reassign ? undefined : rolesOf(item) || undefined}
                aside={
                  <span className="shrink-0 text-xs text-ink-muted">
                    {issuesLabel(openCounts[item.staffIdentityId] ?? 0)}
                  </span>
                }
                className={reassign ? "h-11" : undefined}
              />
            ))
          ) : (
            <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-[13px] text-ink-muted">
              {term
                ? "No technicians match your search."
                : "No other active technicians available."}
            </p>
          )}
        </div>
        {reassign ? (
          <div>
            <label htmlFor={`${id}-reason`} className={modalLabelClasses}>
              Reason for reassignment{" "}
              <span className="font-normal text-ink-muted">(optional)</span>
            </label>
            <textarea
              id={`${id}-reason`}
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Add a reason for the change"
              className={cn(modalFieldClasses, "h-auto resize-y py-2.5")}
            />
            <p className="mt-1.5 text-xs text-ink-muted">
              The issue status will remain{" "}
              <span className="font-bold text-ink">
                {detail.statusLabel || statusLabels[detail.status]}
              </span>
              .
            </p>
          </div>
        ) : (
          <p className="text-xs text-ink-muted">
            Open issues include Reported and In Progress assignments.
          </p>
        )}
        <FormAlert error={action.error} />
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton
          pending={pending}
          disabled={!selected}
          className="sm:min-w-[140px]"
          onClick={() =>
            action.mutate({ technician: selected, reason: reason.trim() })
          }
        >
          Save assignment
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}
