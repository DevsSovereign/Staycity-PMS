"use client";

import { useId, useState, useTransition } from "react";
import { ReceiptText } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalLabelClasses,
} from "@/components/ui/modal";
import { currentUser } from "@/lib/data/current-user";
import type { PropertyCharge } from "@/lib/data/property-setup";
import {
  formatActivityTime,
  formatNaira,
  getVerifiedRate,
} from "@/lib/data/room-rates";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import {
  confirmCharges,
  useChargesConfirmation,
} from "@/lib/rooms/setup-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { ChoiceCard } from "../maintenance/choice-card";
import { BackLink, SuccessBanner, outlineButton } from "./room-parts";

function RequestChangeModal({ onClose }: { onClose: () => void }) {
  const id = useId();
  const [details, setDetails] = useState("");
  const [pending, startTransition] = useTransition();

  const send = () =>
    startTransition(async () => {
      await wait(800);
      toast({
        title: "Change request sent",
        description: "StayCity Administration will review your request.",
      });
      onClose();
    });

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      title="Request a change"
      description="Tell StayCity Administration which fee or deposit needs updating."
    >
      <label htmlFor={`${id}-details`} className={modalLabelClasses}>
        What needs to change?
      </label>
      <textarea
        id={`${id}-details`}
        value={details}
        onChange={(e) => setDetails(e.target.value)}
        rows={4}
        placeholder="e.g. Add a refundable security deposit of ₦20,000 per stay"
        className="w-full resize-none rounded-lg border border-line bg-surface px-3 py-2.5 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-placeholder hover:border-line-strong focus:border-brand-500"
      />
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton
          pending={pending}
          disabled={!details.trim()}
          onClick={send}
        >
          Send request
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

function PriceBreakdown({
  charges,
  roomTypes,
}: {
  charges: PropertyCharge[];
  roomTypes: ApprovedRoomType[];
}) {
  const exampleType =
    roomTypes.find((type) => type.id === charges[0]?.roomTypeId) ??
    roomTypes[0];
  const rate = exampleType ? getVerifiedRate(exampleType.id) : 0;
  const applicable = charges.filter(
    (charge) => charge.roomTypeId === exampleType?.id,
  );
  const subtotal =
    rate + applicable.reduce((total, charge) => total + charge.amount, 0);

  return (
    <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
          <ReceiptText
            className="size-[18px]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </span>
        <h2 className="text-lg font-bold text-ink">Guest price breakdown</h2>
      </div>
      {charges.length && exampleType ? (
        <>
          <p className="mt-4 border-b border-line pb-3 text-xs text-ink-muted">
            Example · 1 night in a {exampleType.name}
          </p>
          <dl className="mt-1 text-xs">
            <div className="flex items-center justify-between gap-3 px-3 py-3">
              <dt className="text-ink-muted">Room rate</dt>
              <dd className="font-semibold text-ink">{formatNaira(rate)}</dd>
            </div>
            {applicable.map((charge) => (
              <div
                key={charge.name}
                className="flex items-center justify-between gap-3 px-3 py-3"
              >
                <dt className="text-ink-muted">{charge.name}</dt>
                <dd className="font-semibold text-ink">
                  {formatNaira(charge.amount)}
                </dd>
              </div>
            ))}
            <div className="flex items-center justify-between gap-3 rounded-lg bg-canvas px-3 py-2.5">
              <dt className="font-semibold text-ink">Subtotal</dt>
              <dd className="font-bold text-ink">{formatNaira(subtotal)}</dd>
            </div>
          </dl>
          <p className="mt-4 text-[11px] text-ink-muted">
            Before applicable taxes.
          </p>
        </>
      ) : (
        <div className="mt-4 border-t border-line pt-5 text-xs">
          <p className="text-ink">
            Confirmed charges appear before guests pay.
          </p>
          <p className="mt-3 text-[11px] text-ink-muted">
            Applicable taxes are listed separately.
          </p>
        </div>
      )}
    </section>
  );
}

type PropertyChargesProps = {
  propertyId: string;
  roomTypes: ApprovedRoomType[];
  charges: PropertyCharge[];
};

export function PropertyCharges({
  propertyId,
  roomTypes,
  charges,
}: PropertyChargesProps) {
  const id = useId();
  const router = useRouter();
  const confirmation = useChargesConfirmation(propertyId);
  const [choice, setChoice] = useState<"none" | "add">("none");
  const [requesting, setRequesting] = useState(false);
  const [pending, startTransition] = useTransition();
  const setupHref = `/properties/${propertyId}/rooms`;
  const hasCharges = charges.length > 0;

  const confirm = () =>
    startTransition(async () => {
      await wait(800);
      confirmCharges(propertyId, {
        by: currentUser.name,
        at: new Date().toISOString(),
      });
      toast({
        title: "Additional property charges check complete",
        description: hasCharges
          ? "Your charges are confirmed for Marketplace bookings."
          : "No additional property charges confirmed.",
      });
    });

  const roomTypeName = (roomTypeId: string) =>
    roomTypes.find((type) => type.id === roomTypeId)?.name ?? "All room types";

  const requestButton = (
    <button
      type="button"
      onClick={() => setRequesting(true)}
      disabled={pending}
      className={cn(outlineButton, "h-10 px-5 text-[13px]")}
    >
      Request a change
    </button>
  );

  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <BackLink href={setupHref}>Back to setup</BackLink>
      <header className="mt-3">
        <h1 className="text-heading font-bold text-ink">
          Additional Property Charges
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Confirm any property fees or deposits guests need to know about before
          booking.
        </p>
      </header>

      {confirmation ? (
        <SuccessBanner
          title="Additional property charges check complete"
          description={`Confirmed by ${confirmation.by} · ${formatActivityTime(confirmation.at)}`}
          className="mt-5"
        />
      ) : null}

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.52fr)]">
        <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
          {hasCharges ? (
            <>
              <h2 className="text-lg font-bold text-ink">
                Charges from your approved listing
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                {confirmation
                  ? "The property manager has confirmed these charges."
                  : "Review the charge and confirm it for Marketplace bookings."}
              </p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[440px] text-left text-[13px]">
                  <thead>
                    <tr className="bg-canvas text-xs text-ink-muted">
                      <th
                        scope="col"
                        className="rounded-l-lg px-3 py-2.5 font-semibold"
                      >
                        Charge
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-semibold">
                        Amount
                      </th>
                      <th
                        scope="col"
                        className="rounded-r-lg px-3 py-2.5 font-semibold"
                      >
                        Applies to
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {charges.map((charge) => (
                      <tr key={charge.name} className="border-b border-line">
                        <td className="px-3 py-3.5 font-bold text-ink">
                          {charge.name}
                        </td>
                        <td className="px-3 py-3.5 font-bold text-ink">
                          {formatNaira(charge.amount)} {charge.basis}
                        </td>
                        <td className="px-3 py-3.5 text-ink-muted">
                          {roomTypeName(charge.roomTypeId)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-4 text-xs text-ink-muted">
                {confirmation
                  ? "Request a change if you need to update a fee or deposit later."
                  : "Request a change if the charge, amount or room type needs updating."}
              </p>
              <div className="mt-5 flex flex-wrap justify-end gap-3 border-t border-line pt-5">
                {requestButton}
                {confirmation ? null : (
                  <ModalButton pending={pending} onClick={confirm}>
                    Confirm charges
                  </ModalButton>
                )}
              </div>
            </>
          ) : confirmation ? (
            <>
              <h2 className="text-lg font-bold text-ink">
                No additional property charges
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                The property manager has confirmed this declaration.
              </p>
              <p className="mt-5 border-t border-line pt-5 text-xs text-ink-muted">
                Request a change if you need to introduce a fee or deposit
                later.
              </p>
              <div className="mt-4 flex justify-end">{requestButton}</div>
            </>
          ) : (
            <>
              <h2 className="text-lg font-bold text-ink">
                Confirm your property charges
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Your approved listing has no additional charges recorded.
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <ChoiceCard
                  name={`${id}-charges`}
                  checked={choice === "none"}
                  onChange={() => setChoice("none")}
                  title="No additional property charges"
                  description="Confirm there are no property fees or deposits to disclose."
                />
                <ChoiceCard
                  name={`${id}-charges`}
                  checked={choice === "add"}
                  onChange={() => setChoice("add")}
                  title="A fee or deposit needs to be added"
                  description="Request a change to your approved charges."
                />
              </div>
              <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-line pt-5">
                <ModalButton
                  tone="secondary"
                  onClick={() => router.push(setupHref)}
                  disabled={pending}
                >
                  Cancel
                </ModalButton>
                {choice === "none" ? (
                  <ModalButton pending={pending} onClick={confirm}>
                    Confirm no additional charges
                  </ModalButton>
                ) : (
                  <ModalButton onClick={() => setRequesting(true)}>
                    Request a change
                  </ModalButton>
                )}
              </div>
            </>
          )}
        </section>
        <PriceBreakdown charges={charges} roomTypes={roomTypes} />
      </div>

      {requesting ? (
        <RequestChangeModal onClose={() => setRequesting(false)} />
      ) : null}
    </div>
  );
}
