"use client";

import { useId, useState, useTransition } from "react";
import {
  ChevronDown,
  Info,
  TriangleAlert,
  UserMinus,
  UserPlus,
} from "lucide-react";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalFieldClasses,
  modalLabelClasses,
} from "@/components/ui/modal";
import type { Technician } from "@/lib/data/maintenance-issues";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { TechnicianAvatar, TechnicianStatusPill } from "./team-parts";

const countryCodes = ["+234", "+233", "+254", "+27", "+44", "+1"];

export type TechnicianDraft = Pick<
  Technician,
  "label" | "specialty" | "countryCode" | "phone"
>;

export const emptyTechnicianDraft: TechnicianDraft = {
  label: "",
  specialty: "",
  countryCode: "+234",
  phone: "",
};

type TechnicianFormModalProps = {
  mode: "add" | "edit";
  initial: TechnicianDraft;
  onClose: () => void;
  onSave: (draft: TechnicianDraft) => void;
};

export function TechnicianFormModal({
  mode,
  initial,
  onClose,
  onSave,
}: TechnicianFormModalProps) {
  const id = useId();
  const [draft, setDraft] = useState(initial);
  const [pending, startTransition] = useTransition();
  const update = (patch: Partial<TechnicianDraft>) =>
    setDraft((current) => ({ ...current, ...patch }));

  const changed = (Object.keys(draft) as (keyof TechnicianDraft)[]).some(
    (key) => draft[key].trim() !== initial[key].trim(),
  );
  const ready = draft.label.trim().length > 0 && (mode === "add" || changed);
  const isAdd = mode === "add";

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      title={isAdd ? "Add technician" : "Edit technician"}
      description={
        isAdd
          ? "Add someone who handles maintenance work at this property."
          : "Update this technician's information."
      }
    >
      <div className="flex flex-col gap-3.5">
        <div>
          <label htmlFor={`${id}-name`} className={modalLabelClasses}>
            Full name <span className="text-danger">*</span>
          </label>
          <input
            id={`${id}-name`}
            type="text"
            autoComplete="name"
            value={draft.label}
            onChange={(e) => update({ label: e.target.value })}
            placeholder="Enter full name"
            className={modalFieldClasses}
          />
        </div>
        <div>
          <label htmlFor={`${id}-specialty`} className={modalLabelClasses}>
            Specialty{" "}
            <span className="font-normal text-ink-muted">(optional)</span>
          </label>
          <input
            id={`${id}-specialty`}
            type="text"
            value={draft.specialty}
            onChange={(e) => update({ specialty: e.target.value })}
            placeholder="e.g. Electrical"
            className={modalFieldClasses}
          />
        </div>
        <div>
          <label htmlFor={`${id}-phone`} className={modalLabelClasses}>
            Phone number{" "}
            <span className="font-normal text-ink-muted">(optional)</span>
          </label>
          <div className="flex gap-2">
            <div className="relative shrink-0">
              <select
                aria-label="Country code"
                value={draft.countryCode}
                onChange={(e) => update({ countryCode: e.target.value })}
                className={cn(
                  modalFieldClasses,
                  "w-[88px] cursor-pointer appearance-none pr-8 font-semibold",
                )}
              >
                {countryCodes.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-ink-muted" />
            </div>
            <input
              id={`${id}-phone`}
              type="number"
              inputMode="tel"
              autoComplete="tel-national"
              value={draft.phone}
              onChange={(e) => update({ phone: e.target.value })}
              placeholder="Enter phone number"
              className={cn(
                modalFieldClasses,
                "min-w-0 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
              )}
            />
          </div>
        </div>
        <p className="flex items-center gap-2 text-xs text-ink-muted">
          <Info className="size-4 shrink-0" strokeWidth={1.75} />
          {isAdd
            ? "This technician can be assigned issues without a PMS account."
            : "Changes will appear on current issue assignments."}
        </p>
      </div>

      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton
          pending={pending}
          disabled={!ready}
          className="sm:min-w-[132px]"
          onClick={() =>
            startTransition(async () => {
              await wait(800);
              onSave({
                ...draft,
                label: draft.label.trim(),
                specialty: draft.specialty.trim(),
              });
            })
          }
        >
          {isAdd ? "Add technician" : "Save changes"}
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

function TechnicianSummary({
  technician,
  index,
  openIssues,
}: {
  technician: Technician;
  index: number;
  openIssues?: number;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <TechnicianAvatar name={technician.label} index={index} />
      <span className="text-[13px] font-bold text-ink">{technician.label}</span>
      <TechnicianStatusPill status={technician.status} />
      {openIssues !== undefined ? (
        <span className="border-l border-line pl-3 text-xs text-ink-muted">
          {openIssues} open {openIssues === 1 ? "issue" : "issues"}
        </span>
      ) : null}
    </div>
  );
}

type StatusModalProps = {
  technician: Technician;
  index: number;
  onClose: () => void;
  onConfirm: () => void;
};

export function DeactivateTechnicianModal({
  technician,
  index,
  onClose,
  onConfirm,
}: StatusModalProps) {
  const [pending, startTransition] = useTransition();

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      size="sm"
      title="Deactivate technician?"
      icon={<UserMinus className="size-5 text-ink" strokeWidth={1.75} />}
    >
      <TechnicianSummary technician={technician} index={index} openIssues={0} />
      <p className="mt-3 text-[13px] text-ink-muted">
        {technician.short} will no longer be available for new maintenance
        assignments. Previous maintenance activity will remain available.
      </p>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton
          tone="danger"
          pending={pending}
          className="sm:min-w-[164px]"
          onClick={() =>
            startTransition(async () => {
              await wait(800);
              onConfirm();
            })
          }
        >
          Deactivate technician
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

export function ReactivateTechnicianModal({
  technician,
  index,
  onClose,
  onConfirm,
}: StatusModalProps) {
  const [pending, startTransition] = useTransition();

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      size="sm"
      title="Reactivate technician?"
      icon={
        <span className="flex size-8 items-center justify-center rounded-lg bg-brand-50 text-brand-500">
          <UserPlus className="size-4" strokeWidth={1.75} />
        </span>
      }
    >
      <TechnicianSummary technician={technician} index={index} />
      <p className="mt-3 text-[13px] text-ink-muted">
        {technician.short} will be available for new maintenance assignments
        again.
      </p>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton
          pending={pending}
          className="sm:min-w-[164px]"
          onClick={() =>
            startTransition(async () => {
              await wait(800);
              onConfirm();
            })
          }
        >
          Reactivate technician
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

export function UnableToDeactivateModal({
  technician,
  index,
  openIssues,
  onClose,
  onViewIssues,
}: {
  technician: Technician;
  index: number;
  openIssues: number;
  onClose: () => void;
  onViewIssues: () => void;
}) {
  return (
    <Modal
      onClose={onClose}
      size="md"
      title="Unable to deactivate technician"
      icon={
        <TriangleAlert className="size-5 text-[#dd900d]" strokeWidth={1.75} />
      }
    >
      <TechnicianSummary technician={technician} index={index} />
      <div className="mt-4 rounded-lg border border-[#f7d9a4] bg-[#fef6e7] px-3.5 py-3">
        <p className="flex items-center gap-2 text-[13px] font-bold text-ink">
          <TriangleAlert className="size-4 text-[#dd900d]" strokeWidth={1.75} />
          {openIssues} open {openIssues === 1 ? "issue" : "issues"} assigned
        </p>
        <p className="mt-1 text-xs text-ink-muted">
          Reassign or unassign these issues before deactivating{" "}
          {technician.short}.
        </p>
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose}>
          Close
        </ModalButton>
        <ModalButton className="sm:min-w-[140px]" onClick={onViewIssues}>
          View open issues
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

export function technicianDraftOf(technician: Technician): TechnicianDraft {
  return {
    label: technician.label,
    specialty: technician.specialty,
    countryCode: technician.countryCode,
    phone: technician.phone,
  };
}
