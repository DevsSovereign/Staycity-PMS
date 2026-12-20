"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  inventoryApi,
  type ActivationChecklist,
  type Offer,
  type Space,
} from "@/lib/api/inventory";
import { humanize } from "@/lib/api/labels";
import { housekeepingApi } from "@/lib/api/operations";
import { plural } from "@/lib/rooms/format";
import {
  conditionLabel,
  offerName,
  useActivationChecklist,
  useInventoryRefresh,
} from "@/lib/rooms/inventory";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { Checkbox } from "../ui/checkbox";
import { FormAlert } from "../ui/form-alert";
import { LoadError } from "../ui/load-error";
import { Modal, ModalButton, ModalFooter } from "../ui/modal";
import { PageSpinner } from "../ui/page-spinner";
import { outlineButton, primaryButton } from "./room-parts";
import {
  Breadcrumb,
  Note,
  Pill,
  SummaryRows,
  cardClasses,
  type PillTone,
} from "./type-parts";

export function requirementTone(met: boolean): PillTone {
  return met ? "green" : "amber";
}

export function requirementLabel(met: boolean) {
  return met ? "Complete" : "Incomplete";
}

export function AssessRoomsModal({
  rooms,
  onClose,
}: {
  rooms: Pick<Space, "id" | "identifier" | "condition">[];
  onClose: () => void;
}) {
  const { propertyId } = useWorkspace();
  const refresh = useInventoryRefresh();
  const [selected, setSelected] = useState(() => rooms.map((room) => room.id));
  const assess = useMutation({
    mutationFn: async (ids: string[]) => {
      for (const id of ids)
        await housekeepingApi.assess(propertyId, id, { condition: "READY" });
    },
    onSettled: () => refresh(),
    onSuccess: (_, ids) => {
      toast({
        title: "Assessment recorded",
        description: `${plural(ids.length, "room")} marked Ready.`,
        tone: "success",
      });
      onClose();
    },
  });
  const pending = assess.isPending;

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      title="Record room assessment"
      description="Confirm the rooms that passed their housekeeping assessment."
    >
      <ul className="divide-y divide-line rounded-lg border border-line">
        {rooms.map((room) => (
          <li key={room.id}>
            <label className="flex cursor-pointer items-center gap-3 px-3.5 py-2.5 text-[13px] text-ink">
              <Checkbox
                checked={selected.includes(room.id)}
                onChange={(event) =>
                  setSelected((value) =>
                    event.target.checked
                      ? [...value, room.id]
                      : value.filter((id) => id !== room.id),
                  )
                }
              />
              <span className="font-semibold">Room {room.identifier}</span>
              <span className="ml-auto text-xs text-ink-muted">
                {conditionLabel(room.condition)}
              </span>
            </label>
          </li>
        ))}
      </ul>
      <FormAlert error={assess.error} className="mt-4" />
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton
          onClick={() => assess.mutate(selected)}
          pending={pending}
          disabled={!selected.length}
        >
          Mark as Ready
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

export function ActivateRoomType({
  propertyId,
  offer,
}: {
  propertyId: string;
  offer: Offer;
}) {
  const checklist = useActivationChecklist(offer.id);
  if (checklist.isPending) return <PageSpinner />;
  if (checklist.error)
    return (
      <LoadError
        error={checklist.error}
        onRetry={() => checklist.refetch()}
        retrying={checklist.isFetching}
      />
    );
  return (
    <ActivationView
      propertyId={propertyId}
      offer={offer}
      checklist={checklist.data}
    />
  );
}

function ActivationView({
  propertyId,
  offer,
  checklist,
}: {
  propertyId: string;
  offer: Offer;
  checklist: ActivationChecklist;
}) {
  const router = useRouter();
  const workspace = useWorkspace();
  const refresh = useInventoryRefresh();
  const [confirmed, setConfirmed] = useState(false);
  const roomsHref = `/properties/${propertyId}/rooms`;
  const typeHref = `${roomsHref}/types/${offer.id}`;
  const name = checklist.offer.name || offerName(offer);
  const activate = useMutation({
    mutationFn: () =>
      inventoryApi.activate(
        workspace.propertyId,
        offer.id,
        checklist.managementDeclarationRequired
          ? { managementDeclaration: true }
          : {},
      ),
    onSuccess: async () => {
      await refresh();
      toast({ title: "Room type activated", description: name });
      router.push(typeHref);
    },
  });
  const pending = activate.isPending;
  const alreadyActive = checklist.offer.isActive && !pending;
  const canActivate = workspace.can("inventory.write");
  const published = workspace.property.publicationStatus === "PUBLISHED";

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        separator="slash"
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
          { label: "Activate accommodation" },
        ]}
      />
      <header className="mt-2">
        <h1 className="text-heading font-bold text-ink">
          Activate accommodation
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Review the completed items before this guest-facing offer goes live
          and confirm its accuracy.
        </p>
      </header>

      {alreadyActive ? (
        <section
          className={cn(
            cardClasses,
            "mt-5 flex flex-col items-center py-12 text-center",
          )}
        >
          <p className="text-base font-bold text-ink">
            {name} is already active
          </p>
          <p className="mt-1 text-[13px] text-ink-muted">
            This offer is open for eligible new sales.
          </p>
          <Link
            href={typeHref}
            className={cn(primaryButton, "mt-4 h-10 px-4 text-[13px]")}
          >
            View room type
          </Link>
        </section>
      ) : (
        <>
          <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
            <section className={cardClasses}>
              <h2 className="text-lg font-bold text-ink">
                Activation checklist
              </h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[480px] text-left text-[13px]">
                  <thead>
                    <tr className="bg-canvas text-xs text-ink-muted">
                      <th
                        scope="col"
                        className="rounded-l-lg px-3 py-2.5 font-semibold"
                      >
                        Requirement
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-semibold">
                        Status
                      </th>
                      <th
                        scope="col"
                        className="rounded-r-lg px-3 py-2.5 font-semibold"
                      >
                        Details
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {checklist.requirements.map((row) => (
                      <tr
                        key={row.key}
                        className="border-b border-line last:border-b-0"
                      >
                        <td className="px-3 py-3 font-semibold text-ink">
                          {row.label}
                        </td>
                        <td className="px-3 py-3">
                          <Pill tone={requirementTone(row.met)}>
                            {requirementLabel(row.met)}
                          </Pill>
                        </td>
                        <td className="px-3 py-3 text-ink">
                          {row.detail ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-lg bg-canvas px-3.5 py-3 text-[13px] text-ink">
                <Checkbox
                  className="mt-px"
                  checked={confirmed}
                  disabled={!checklist.ready || pending || !canActivate}
                  onChange={(event) => setConfirmed(event.target.checked)}
                />
                I confirm this accommodation name and all guest-facing details
                are accurate.
              </label>
              <FormAlert error={activate.error} className="mt-4" />
            </section>

            <div className="flex flex-col gap-4">
              <section className={cardClasses}>
                <h2 className="text-lg font-bold text-ink">
                  Publication context
                </h2>
                <SummaryRows
                  className="mt-2"
                  rows={[
                    {
                      label: "Property",
                      value: (
                        <Pill tone={published ? "green" : "gray"}>
                          {humanize(workspace.property.publicationStatus)}
                        </Pill>
                      ),
                    },
                    {
                      label: "Offer",
                      value: (
                        <Pill tone="gray">
                          {humanize(checklist.offer.status)}
                        </Pill>
                      ),
                    },
                    {
                      label: "After activation",
                      value: <Pill tone="green">Active</Pill>,
                    },
                    { label: "New sales", value: "Subject to eligibility" },
                  ]}
                />
              </section>
              <Note tone="info" title="No routine approval">
                Activation uses system validation. Significant changes are
                recorded for oversight.
              </Note>
            </div>
          </div>
          <div className="mt-5 flex justify-end gap-3">
            <Link
              href={typeHref}
              className={cn(
                outlineButton,
                "h-10 border-line-strong px-4 text-[13px]",
                pending && "pointer-events-none opacity-60",
              )}
            >
              Back
            </Link>
            <button
              type="button"
              onClick={() => activate.mutate()}
              disabled={
                !checklist.ready || !confirmed || pending || !canActivate
              }
              aria-busy={pending || undefined}
              className={cn(
                primaryButton,
                "h-10 min-w-[160px] px-4 text-[13px]",
                pending && "disabled:bg-brand-500",
              )}
            >
              {pending ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-label="Activating room type"
                />
              ) : (
                "Activate room type"
              )}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
