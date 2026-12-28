"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { inventoryApi, type Offer } from "@/lib/api/inventory";
import { fieldError } from "@/lib/api/errors";
import { offerName, useInventoryRefresh } from "@/lib/rooms/inventory";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { FormAlert } from "../ui/form-alert";
import { OptionSelect } from "../ui/option-select";
import { outlineButton, primaryButton } from "./room-parts";
import { offerStatus } from "./room-type-form";
import {
  Breadcrumb,
  Note,
  Pill,
  SummaryRows,
  cardClasses,
  fieldInput,
  fieldLabel,
} from "./type-parts";

export function RetireRoomType({
  propertyId,
  offer,
}: {
  propertyId: string;
  offer: Offer;
}) {
  const router = useRouter();
  const workspace = useWorkspace();
  const refresh = useInventoryRefresh();
  const [reason, setReason] = useState("");
  const roomsHref = `/properties/${propertyId}/rooms`;
  const name = offerName(offer);
  const status = offerStatus(offer);
  const retire = useMutation({
    mutationFn: () =>
      inventoryApi.retireOffer(workspace.propertyId, offer.id, reason.trim()),
    onSuccess: async () => {
      await refresh();
      toast({ title: "Room type retired", description: name });
      router.push(`${roomsHref}/types`);
    },
  });
  const reasonError = fieldError(retire.error, "reason");

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
          { label: "Retire room type" },
        ]}
      />
      <header className="mt-2">
        <h1 className="text-heading font-bold text-ink">Retire room type</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Permanently withdraw the offer and retire its physical rooms only when
          safe.
        </p>
      </header>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Details</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="retire-type" className={fieldLabel}>
                Room type <span className="text-danger">*</span>
              </label>
              <input
                id="retire-type"
                value={name}
                readOnly
                className={fieldInput}
              />
            </div>
            <div>
              <label htmlFor="retire-rooms" className={fieldLabel}>
                Registered rooms
              </label>
              <input
                id="retire-rooms"
                value={offer.registered}
                readOnly
                className={fieldInput}
              />
            </div>
            <div>
              <label htmlFor="retire-reason" className={fieldLabel}>
                Reason <span className="text-danger">*</span>
              </label>
              <OptionSelect
                group="inventory.offerRetirementReasons"
                id="retire-reason"
                required
                value={reason}
                aria-invalid={Boolean(reasonError)}
                onChange={setReason}
                placeholder="Select a reason"
                className={fieldInput}
              />
              {reasonError ? (
                <p className="mt-1 text-xs text-danger">{reasonError}</p>
              ) : null}
            </div>
            <div>
              <label htmlFor="retire-action" className={fieldLabel}>
                Action
              </label>
              <input
                id="retire-action"
                value="Retire after validation"
                readOnly
                className={fieldInput}
              />
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-4">
          <section className={cardClasses}>
            <h2 className="text-lg font-bold text-ink">Impact</h2>
            <SummaryRows
              className="mt-2"
              rows={[
                {
                  label: "Current offer",
                  value: status ? (
                    <Pill tone={status.tone}>{status.label}</Pill>
                  ) : (
                    "—"
                  ),
                },
                {
                  label: "Active physical rooms",
                  value: `${offer.registered} → 0`,
                },
                { label: "New sales", value: "Stop on successful retirement" },
                { label: "History", value: "Retained" },
              ]}
            />
          </section>
          <FormAlert error={retire.error} />
          <Note tone="warning" title="Protect existing commitments">
            Check every affected physical space, stay, hold and date before
            retiring. Do not cancel or substitute automatically.
          </Note>
          <div className="flex justify-end gap-3">
            <Link
              href={`${roomsHref}/types/${offer.id}`}
              className={cn(
                outlineButton,
                "h-10 border-line-strong px-4 text-[13px]",
              )}
            >
              Cancel
            </Link>
            <button
              type="button"
              onClick={() => retire.mutate()}
              disabled={
                !reason.trim() ||
                retire.isPending ||
                !workspace.can("inventory.write")
              }
              aria-busy={retire.isPending || undefined}
              className={cn(
                primaryButton,
                "h-10 min-w-[140px] px-4 text-[13px]",
                retire.isPending && "disabled:bg-brand-500",
              )}
            >
              {retire.isPending ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-label="Loading"
                />
              ) : (
                "Retire room type"
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
