"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, LoaderCircle } from "lucide-react";
import { StaffDialogShell } from "@/components/staff/staff-ui";
import { FormAlert } from "@/components/ui/form-alert";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { staffApi, staffKeys, type StaffGrant } from "@/lib/api/staff";
import { cn } from "@/lib/utils/cn";

export type StaffActionKind =
  "suspend" | "reactivate" | "remove" | "resend" | "cancel-invite";

type ActionCopy = {
  title: string;
  description: string;
  cancelLabel: string;
  confirmLabel: string;
  tone: "danger" | "brand";
  cancelClassName?: string;
};

function actionCopy(
  kind: StaffActionKind,
  member: StaffGrant,
  propertyName: string,
): ActionCopy {
  switch (kind) {
    case "suspend":
      return {
        title: "Suspend staff access to this property?",
        description: `${member.fullName} will temporarily lose access to ${propertyName}. You can reactivate their access later.`,
        cancelLabel: "Cancel",
        confirmLabel: "Suspend Access",
        tone: "danger",
      };
    case "reactivate":
      return {
        title: "Reactivate staff access?",
        description: `${member.fullName} will regain access to ${propertyName} with their assigned roles.`,
        cancelLabel: "Keep suspended",
        confirmLabel: "Reactivate Access",
        tone: "brand",
        cancelClassName: "border-brand-500 text-brand-600 hover:bg-brand-50",
      };
    case "remove":
      return {
        title: "Remove staff access to this property?",
        description: `This will remove ${member.fullName}'s roles and access to ${propertyName}. They will no longer be able to manage this property.`,
        cancelLabel: "Keep Access",
        confirmLabel: "Remove Access",
        tone: "danger",
      };
    case "resend":
      return {
        title: "Resend invitation?",
        description: `We'll email a new invitation to ${member.fullName} at ${member.email}.`,
        cancelLabel: "Cancel",
        confirmLabel: "Resend Invitation",
        tone: "brand",
      };
    case "cancel-invite":
      return {
        title: "Cancel invitation?",
        description: `This will cancel the pending invitation for ${member.fullName}. They will no longer be able to join ${propertyName}.`,
        cancelLabel: "Keep Invitation",
        confirmLabel: "Cancel Invitation",
        tone: "danger",
      };
  }
}

export function staffActionToast(kind: StaffActionKind, member: StaffGrant) {
  switch (kind) {
    case "suspend":
      return `${member.fullName}'s access was suspended.`;
    case "reactivate":
      return `${member.fullName}'s access was reactivated.`;
    case "remove":
      return `${member.fullName}'s access was removed.`;
    case "cancel-invite":
      return `Invitation for ${member.fullName} was cancelled.`;
    case "resend":
      return `An invitation has been emailed to ${member.fullName} at ${member.email}`;
  }
}

export function StaffActionDialog({
  kind,
  member,
  onClose,
  onCompleted,
}: {
  kind: StaffActionKind;
  member: StaffGrant;
  onClose: () => void;
  onCompleted: (kind: StaffActionKind, member: StaffGrant) => void;
}) {
  const { propertyId, property } = useWorkspace();
  const queryClient = useQueryClient();
  const copy = actionCopy(kind, member, property.name);

  const mutation = useMutation({
    mutationFn: () => {
      if (kind === "suspend")
        return staffApi.setStatus(propertyId, member.id, "SUSPENDED");
      if (kind === "reactivate")
        return staffApi.setStatus(propertyId, member.id, "ACTIVE");
      if (kind === "resend") return staffApi.resend(propertyId, member.id);
      return staffApi.revoke(propertyId, member.id);
    },
    onSuccess: () => {
      onCompleted(kind, member);
      if (kind === "remove" || kind === "cancel-invite") {
        queryClient.removeQueries({
          queryKey: staffKeys.detail(propertyId, member.id),
        });
      }
      void queryClient.invalidateQueries({
        queryKey: staffKeys.all(propertyId),
      });
    },
  });

  return (
    <StaffDialogShell
      title={copy.title}
      description={copy.description}
      onClose={mutation.isPending ? () => undefined : onClose}
    >
      <FormAlert error={mutation.error} className="mt-4" />
      <div className="mt-5 flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          disabled={mutation.isPending}
          className={cn(
            "h-9 rounded-lg border px-4 text-xs font-semibold disabled:opacity-50",
            copy.cancelClassName ?? "border-line text-ink hover:bg-canvas",
          )}
        >
          {copy.cancelLabel}
        </button>
        <button
          type="button"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending}
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white disabled:opacity-60",
            copy.tone === "danger"
              ? "bg-danger hover:bg-danger/90"
              : "bg-brand-500 hover:bg-brand-600",
          )}
        >
          {mutation.isPending ? (
            <LoaderCircle
              className="size-3.5 animate-spin"
              aria-label="Loading"
            />
          ) : null}
          {copy.confirmLabel}
        </button>
      </div>
    </StaffDialogShell>
  );
}

export function InvitationSentDialog({
  message,
  onClose,
}: {
  message: string;
  onClose: () => void;
}) {
  return (
    <StaffDialogShell title="Invitation sent" onClose={onClose}>
      <div className="mt-2 flex flex-col items-center text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <CheckCircle2 className="size-6" aria-hidden="true" />
        </span>
        <p className="mt-3 text-sm font-bold text-ink">Invitation sent</p>
        <p className="mt-1 text-xs leading-5 text-ink-muted">{message}</p>
        <button
          type="button"
          onClick={onClose}
          className="mt-5 h-10 w-full rounded-lg bg-brand-500 text-sm font-semibold text-white hover:bg-brand-600"
        >
          Close
        </button>
      </div>
    </StaffDialogShell>
  );
}
