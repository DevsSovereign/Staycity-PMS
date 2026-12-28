"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { fieldError } from "@/lib/api/errors";
import { ratesApi, scheduleAuthor, scheduleStatus } from "@/lib/api/rates";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { FormAlert } from "../ui/form-alert";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalFieldClasses,
  modalLabelClasses,
} from "../ui/modal";
import { outlineButton, primaryButton } from "./room-parts";
import { SpecialRateModal } from "./pricing-modals";
import {
  DetailsCard,
  Loading,
  NotFound,
  PricingFrame,
  RecordPill,
  formatMoney,
  longDayLabel,
  longStamp,
  nightsList,
  offerName,
  scheduleNights,
  shiftDay,
  useRefreshPricing,
  useSchedules,
  useTypeContext,
  weekdaysLabel,
} from "./pricing-parts";
import { Note } from "./type-parts";

const buttonSize = "h-10 min-w-[150px] px-4 text-[13px]";

export function SpecialRateDetail({
  roomTypeId,
  scheduleId,
}: {
  roomTypeId: string;
  scheduleId: string;
}) {
  const { propertyId, can } = useWorkspace();
  const { today, offers, offer, hrefs, notFound } = useTypeContext(roomTypeId);
  const schedules = useSchedules(roomTypeId);
  const refresh = useRefreshPricing();
  const [modal, setModal] = useState<"edit" | "end" | null>(null);
  const [reason, setReason] = useState("");

  const end = useMutation({
    mutationFn: () =>
      ratesApi.endSchedule(propertyId, scheduleId, reason.trim()),
    onSuccess: async () => {
      await refresh();
      setModal(null);
      toast({ title: "Special rate ended", tone: "success" });
    },
  });

  return (
    <Loading queries={[offers, schedules]}>
      {() => {
        if (!today) return null;
        if (!offer) return notFound;
        const name = offerName(offer);
        const special = schedules.data?.find(
          (item) => item.id === scheduleId && item.kind === "SPECIAL",
        );
        if (!special)
          return (
            <NotFound
              title="Special rate not found"
              text="This special rate isn't recorded for this room type."
              href={hrefs.type}
              label={`Back to ${name} pricing`}
            />
          );

        const status = scheduleStatus(special, today);
        const nights = scheduleNights(special);
        const open =
          (status === "scheduled" || status === "effective") &&
          can("inventory.write");
        const author = scheduleAuthor(special);
        const endReason = special.endReason ?? special.endedReason;

        return (
          <PricingFrame
            crumbs={[
              { label: "Rooms & Inventory", href: hrefs.rooms },
              { label: "Rates & restrictions", href: hrefs.rates },
              { label: name, href: hrefs.type },
              { label: special.name ?? "Special rate" },
            ]}
            title={special.name ?? "Special rate"}
            description={
              nights.length
                ? `The shared special rate ${status === "ended" ? "replaced" : "replaces"} the standard rate on ${nightsList(nights, true)}.`
                : "This special rate covers no stay nights."
            }
            action={
              open ? (
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setReason("");
                      end.reset();
                      setModal("end");
                    }}
                    className={cn(outlineButton, buttonSize)}
                  >
                    End special rate
                  </button>
                  <button
                    type="button"
                    onClick={() => setModal("edit")}
                    className={cn(primaryButton, buttonSize)}
                  >
                    Edit schedule
                  </button>
                </div>
              ) : null
            }
          >
            <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
              <DetailsCard
                title="Details"
                rows={[
                  { label: "Room type", value: name },
                  {
                    label: "First night",
                    value: longDayLabel(special.startDate),
                  },
                  {
                    label: "First night after rate",
                    value: special.endDate
                      ? longDayLabel(shiftDay(special.endDate, 1))
                      : "—",
                  },
                  {
                    label: "Weekdays",
                    value: weekdaysLabel(special.weekdays, true),
                  },
                  {
                    label: "Nightly special",
                    value: formatMoney(special.nightlyRate, offer.currency),
                  },
                  { label: "Applies to", value: "Direct + Marketplace" },
                  ...(special.reason
                    ? [{ label: "Reason", value: special.reason }]
                    : []),
                ]}
              />
              <div className="flex flex-col gap-4">
                <DetailsCard
                  title="Rate state"
                  rows={[
                    { label: "Status", value: <RecordPill status={status} /> },
                    ...(author ? [{ label: "Created by", value: author }] : []),
                    ...(special.createdAt
                      ? [
                          {
                            label: "Created",
                            value: longStamp(special.createdAt),
                          },
                        ]
                      : []),
                    ...(special.endedAt
                      ? [{ label: "Ended", value: longStamp(special.endedAt) }]
                      : []),
                    ...(endReason
                      ? [{ label: "Reason for ending", value: endReason }]
                      : []),
                    { label: "Existing terms", value: "Protected" },
                  ]}
                />
                <Note tone="info" title="Manage prospectively">
                  Editing ends this special rate and schedules a new one.
                  Existing confirmed or held terms are not repriced.
                </Note>
              </div>
            </div>
            {modal === "edit" ? (
              <SpecialRateModal
                offers={offers.data ?? []}
                initialOfferId={offer.id}
                today={today}
                editing={special}
                onClose={() => setModal(null)}
              />
            ) : modal === "end" ? (
              <Modal
                onClose={() => setModal(null)}
                busy={end.isPending}
                size="sm"
                title="End special rate?"
                description={special.name ?? "Special rate"}
              >
                <div className="flex flex-col gap-4 border-t border-line pt-4">
                  <p className="text-[13px] text-ink">
                    Remaining nights return to the standard rate. Confirmed
                    bookings and valid holds keep their prices.
                  </p>
                  <div>
                    <label htmlFor="special-end" className={modalLabelClasses}>
                      Reason for ending <span className="text-danger">*</span>
                    </label>
                    <input
                      id="special-end"
                      type="text"
                      required
                      maxLength={120}
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                      className={modalFieldClasses}
                    />
                    {fieldError(end.error, "reason") ? (
                      <p role="alert" className="mt-1 text-xs text-danger">
                        {fieldError(end.error, "reason")}
                      </p>
                    ) : null}
                  </div>
                  <FormAlert error={end.error} />
                </div>
                <ModalFooter>
                  <ModalButton
                    tone="secondary"
                    onClick={() => setModal(null)}
                    disabled={end.isPending}
                  >
                    Cancel
                  </ModalButton>
                  <ModalButton
                    tone="danger"
                    pending={end.isPending}
                    disabled={!reason.trim()}
                    onClick={() => end.mutate()}
                  >
                    End special rate
                  </ModalButton>
                </ModalFooter>
              </Modal>
            ) : null}
          </PricingFrame>
        );
      }}
    </Loading>
  );
}
