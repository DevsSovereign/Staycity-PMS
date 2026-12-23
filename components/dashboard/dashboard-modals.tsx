"use client";

import { Info } from "lucide-react";
import { FormAlert } from "@/components/ui/form-alert";
import { Modal, ModalButton, ModalFooter } from "@/components/ui/modal";
import { humanize } from "@/lib/api/labels";
import type { Requirement } from "@/lib/api/setup";
import { cn } from "@/lib/utils/cn";
import { requirementTone, toneClasses } from "./setup-parts";

function RequirementList({ items }: { items: Requirement[] }) {
  return (
    <ul className="mt-2 divide-y divide-line rounded-xl border border-line">
      {items.map((item) => (
        <li key={item.code} className="flex flex-col gap-1 px-3.5 py-3">
          <div className="flex items-start justify-between gap-3">
            <span className="text-[13px] text-ink">{item.label}</span>
            <span
              className={cn(
                "inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-[11px] font-semibold whitespace-nowrap",
                toneClasses[requirementTone(item.status)],
              )}
            >
              {humanize(item.status)}
            </span>
          </div>
          {item.nextAction ? (
            <p className="text-xs text-ink-muted">{item.nextAction}</p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

type RequirementsModalProps = {
  title: string;
  propertyName: string;
  heading: string;
  requirements: Requirement[];
  note?: string | null;
  onClose: () => void;
  retry?: {
    pending: boolean;
    error: unknown;
    onRetry: () => void;
  };
};

export function RequirementsModal({
  title,
  propertyName,
  heading,
  requirements,
  note,
  onClose,
  retry,
}: RequirementsModalProps) {
  return (
    <Modal title={title} description={propertyName} onClose={onClose}>
      {retry ? <FormAlert error={retry.error} className="mb-4" /> : null}
      <h3 className="text-[13px] font-semibold text-ink">{heading}</h3>
      <RequirementList items={requirements} />
      {note ? (
        <p className="mt-5 flex items-start gap-2 text-xs text-ink-muted">
          <Info
            className="mt-px size-3.5 shrink-0 text-brand-500"
            strokeWidth={2}
            aria-hidden="true"
          />
          {note}
        </p>
      ) : null}
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose}>
          Close
        </ModalButton>
        {retry ? (
          <ModalButton pending={retry.pending} onClick={retry.onRetry}>
            Retry final checks
          </ModalButton>
        ) : null}
      </ModalFooter>
    </Modal>
  );
}
