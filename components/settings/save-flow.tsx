"use client";

import { useState } from "react";
import {
  useMutation,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { FormAlert } from "@/components/ui/form-alert";
import { Modal, ModalButton, ModalFooter } from "@/components/ui/modal";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { ApiError, isApiError } from "@/lib/api/errors";
import { setupApi } from "@/lib/api/setup";
import type { Operation } from "@/lib/api/types";
import { useOperationReference } from "@/lib/api/use-operation";
import {
  Notice,
  Pill,
  ReviewChangesModal,
  SettingRows,
  type ChangeRow,
} from "./settings-parts";
import { toast } from "@/lib/toast/toast-store";

type Step = "form" | "review" | "unverified";

export function useSettingsSave<TBody extends object>({
  save,
  invalidate,
  onSaved,
}: {
  save: (body: TBody & { reason?: string } & Operation) => Promise<unknown>;
  invalidate: QueryKey[];
  onSaved: () => void;
}) {
  const { propertyId } = useWorkspace();
  const queryClient = useQueryClient();
  const op = useOperationReference("OP-SET");
  const [step, setStep] = useState<Step>("form");
  const [reason, setReason] = useState("");
  const [reference, setReference] = useState("");

  const finish = () => {
    setStep("form");
    invalidate.forEach((queryKey) =>
      queryClient.invalidateQueries({ queryKey }),
    );
    toast({ title: "Changes saved" });
    onSaved();
  };

  const mutation = useMutation({
    mutationFn: (body: TBody) => {
      const operationReference = op.current();
      setReference(operationReference);
      return save({
        ...body,
        reason: reason.trim() || undefined,
        operationReference,
      });
    },
    onSuccess: () => {
      op.settle();
      finish();
    },
    onError: (error) => {
      op.settle(error);
      if (!isApiError(error) || error.status >= 500) setStep("unverified");
    },
  });

  const check = useMutation({
    mutationFn: () => setupApi.operation(propertyId, reference),
    onSuccess: (status) => {
      if (status.status === "SUCCEEDED") {
        op.settle();
        finish();
      }
    },
  });

  const checkFailure =
    check.data?.status === "FAILED" && check.data.failure
      ? new ApiError(422, check.data.failure, null)
      : check.error;

  return {
    step,
    reason,
    setReason,
    reference,
    mutation,
    check,
    checkFailure,
    open: () => {
      mutation.reset();
      setStep("review");
    },
    close: () => {
      check.reset();
      setStep("form");
    },
  };
}

export function SaveFlowModals<TBody extends object>({
  flow,
  title,
  description,
  changes,
  body,
}: {
  flow: ReturnType<typeof useSettingsSave<TBody>>;
  title: string;
  description: string;
  changes: ChangeRow[];
  body: TBody;
}) {
  if (flow.step === "review") {
    return (
      <ReviewChangesModal
        title={title}
        description={description}
        changes={changes}
        pending={flow.mutation.isPending}
        error={flow.mutation.error}
        reason={flow.reason}
        onReasonChange={flow.setReason}
        onBack={flow.close}
        onConfirm={() => flow.mutation.mutate(body)}
      />
    );
  }
  if (flow.step === "unverified") {
    const pending = flow.check.isPending || flow.mutation.isPending;
    return (
      <Modal
        title="Unable to confirm the update"
        description="Check the saved result before submitting changes again."
        onClose={flow.close}
        busy={pending}
        size="lg"
      >
        <Notice tone="warning" title="Result not yet verified" className="pb-6">
          Your changes may have been received. Check status to avoid a
          conflicting update.
        </Notice>
        <SettingRows
          className="mt-3 mb-6"
          rows={[
            { label: "Operation reference", value: flow.reference },
            {
              label: "Status",
              value: (
                <Pill
                  tone={flow.check.data?.status === "FAILED" ? "gray" : "amber"}
                >
                  {flow.check.data?.status === "FAILED"
                    ? "Not saved"
                    : "Verification pending"}
                </Pill>
              ),
            },
          ]}
        />
        <FormAlert error={flow.checkFailure} className="mb-6" />
        <ModalFooter>
          <ModalButton tone="secondary" onClick={flow.close} disabled={pending}>
            Close
          </ModalButton>
          <ModalButton onClick={() => flow.check.mutate()} pending={pending}>
            Check status
          </ModalButton>
        </ModalFooter>
      </Modal>
    );
  }
  return null;
}
