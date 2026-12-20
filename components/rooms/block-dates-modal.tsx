"use client";

import { useState } from "react";
import { Lock, TriangleAlert } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { Modal, ModalButton, ModalFooter } from "@/components/ui/modal";
import { maintenanceApi, type BlockedDatesImpact } from "@/lib/api/operations";
import { useOperationReference } from "@/lib/api/use-operation";
import { useInventoryRefresh } from "@/lib/rooms/inventory";
import { toast } from "@/lib/toast/toast-store";
import { FormAlert } from "../ui/form-alert";
import { BlockFormFields, useBlockForm } from "./restriction-modals";

export function ModalIcon({ icon: Icon }: { icon: typeof Lock }) {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
      <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
    </span>
  );
}

type BlockDatesModalProps = {
  propertyId: string;
  initialSpaceId?: string;
  onClose: () => void;
  onSaved?: (identifiers: string[]) => void;
};

export function BlockDatesModal({
  initialSpaceId,
  onClose,
  onSaved,
}: BlockDatesModalProps) {
  const workspace = useWorkspace();
  const refresh = useInventoryRefresh();
  const op = useOperationReference("OP-BLOCK");
  const form = useBlockForm({ initialSpaceId });
  const [impact, setImpact] = useState<BlockedDatesImpact | null>(null);

  const body = () => {
    const draft = form.draft;
    if (!draft) throw new Error();
    return {
      ...(draft.spaceIds.length
        ? { spaceIds: draft.spaceIds }
        : { offerId: draft.offerId }),
      startDate: draft.startDate,
      endDate: draft.endDate,
      reason: draft.reason,
      isPrivateUse: draft.isPrivateUse,
    };
  };

  const save = useMutation({
    mutationFn: async () => {
      const checked = await maintenanceApi.blockedDatesImpact(
        workspace.propertyId,
        body(),
      );
      setImpact(checked);
      const allowed =
        checked.canClose ||
        (form.isPrivateUse && checked.privateUseWouldOverride);
      if (!allowed) return null;
      await maintenanceApi.blockDates(workspace.propertyId, {
        ...body(),
        operationReference: op.current(),
      });
      return checked;
    },
    onSuccess: async (checked) => {
      if (!checked) return;
      op.settle();
      await refresh();
      const identifiers = checked.rooms.map((room) => room.identifier);
      toast({
        title: "Dates blocked",
        description:
          form.summary ?? "The selected rooms were blocked for those dates.",
      });
      onSaved?.(identifiers);
      onClose();
    },
    onError: (error) => op.settle(error),
  });

  const conflicts = impact
    ? [...new Set([...impact.conflicts, ...impact.shortfalls])]
    : [];

  return (
    <Modal
      onClose={onClose}
      busy={save.isPending}
      size="lg"
      icon={<ModalIcon icon={Lock} />}
      title="Block dates"
      description="Remove rooms from availability for repairs, owner use or other closures."
    >
      <div className="flex flex-col gap-4 border-t border-line pt-4">
        <BlockFormFields form={form} error={save.error} />
        {conflicts.length ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-danger/20 bg-[#fdecec] px-4 py-3"
          >
            <TriangleAlert
              className="mt-0.5 size-4 shrink-0 text-danger"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <ul className="flex flex-col gap-1 text-xs text-danger">
              {conflicts.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        ) : null}
        <FormAlert error={save.error} />
      </div>
      <ModalFooter>
        <ModalButton
          tone="secondary"
          onClick={onClose}
          disabled={save.isPending}
        >
          Cancel
        </ModalButton>
        <ModalButton
          pending={save.isPending}
          disabled={!form.draft || form.loading}
          onClick={() => save.mutate()}
        >
          Save block
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}
