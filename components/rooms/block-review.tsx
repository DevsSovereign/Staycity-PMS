"use client";

import { OptionLabel } from "@/components/ui/option-select";
import { useState } from "react";
import { CircleCheck, Info, LoaderCircle, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  maintenanceApi,
  maintenanceKeys,
  type BlockedDatesInput,
} from "@/lib/api/operations";
import { useOperationReference } from "@/lib/api/use-operation";
import { nightCount, stayRange } from "@/lib/rooms/format";
import {
  spaceConditionLabel,
  offerName,
  useInventoryRefresh,
  useOffer,
} from "@/lib/rooms/inventory";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { humanize } from "@/lib/api/labels";
import { Checkbox } from "../ui/checkbox";
import { FormAlert } from "../ui/form-alert";
import { LoadError } from "../ui/load-error";
import { PageSpinner } from "../ui/page-spinner";
import {
  RestrictionBlockModal,
  blocksHref,
  type BlockDraftParams,
} from "./restriction-modals";
import { outlineButton, primaryButton } from "./room-parts";
import { Breadcrumb, Pill, cardClasses } from "./type-parts";

const buttonSize = "h-10 min-w-[150px] px-4 text-[13px]";

const columns = [
  "Room",
  "Condition",
  "Occupancy",
  "Already closed",
  "Booked",
  "Result",
];

function useDraft(): BlockDraftParams | null {
  const params = useSearchParams();
  const offerId = params.get("offerId");
  const startDate = params.get("startDate");
  const endDate = params.get("endDate");
  const reason = params.get("reason");
  if (!offerId || !startDate || !endDate || !reason) return null;
  return {
    offerId,
    spaceIds: (params.get("spaceIds") ?? "").split(",").filter(Boolean),
    startDate,
    endDate,
    reason,
    isPrivateUse: params.get("isPrivateUse") === "1",
  };
}

function toInput(draft: BlockDraftParams, isPrivateUse: boolean) {
  const body: BlockedDatesInput = {
    startDate: draft.startDate,
    endDate: draft.endDate,
    reason: draft.reason,
    isPrivateUse,
  };
  if (draft.spaceIds.length) body.spaceIds = draft.spaceIds;
  else body.offerId = draft.offerId;
  return body;
}

export function BlockReview({ propertyId }: { propertyId: string }) {
  const draft = useDraft();
  const listHref = blocksHref(propertyId);
  if (!draft)
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <p className="text-xl font-bold text-ink">No block to review</p>
        <p className="mt-1 text-sm text-ink-muted">
          Start from Block dates to check the impact of a new block.
        </p>
        <Link href={listHref} className={cn(primaryButton, buttonSize, "mt-4")}>
          Room status &amp; blocks
        </Link>
      </div>
    );
  return (
    <Review key={JSON.stringify(draft)} propertyId={propertyId} draft={draft} />
  );
}

function Review({
  propertyId,
  draft,
}: {
  propertyId: string;
  draft: BlockDraftParams;
}) {
  const router = useRouter();
  const workspace = useWorkspace();
  const refresh = useInventoryRefresh();
  const op = useOperationReference("OP-BLOCK");
  const offer = useOffer(draft.offerId);
  const [privateUse, setPrivateUse] = useState(draft.isPrivateUse);
  const [editing, setEditing] = useState(false);
  const roomsHref = `/properties/${propertyId}/rooms`;
  const listHref = blocksHref(propertyId);
  const input = toInput(draft, privateUse);

  const impact = useQuery({
    queryKey: [
      ...maintenanceKeys.all(workspace.propertyId),
      "blocked-dates-impact",
      input,
    ],
    queryFn: () =>
      maintenanceApi.blockedDatesImpact(workspace.propertyId, input),
  });

  const save = useMutation({
    mutationFn: () =>
      maintenanceApi.blockDates(workspace.propertyId, {
        ...input,
        operationReference: op.current(),
      }),
    onSuccess: async (result) => {
      op.settle();
      await refresh();
      const rooms = impact.data?.roomCount ?? 0;
      toast({
        title: "Block saved",
        description: `${rooms === 1 ? "1 room is" : `${rooms} rooms are`} restricted for ${stayRange(draft.startDate, draft.endDate)}.`,
        tone: "success",
      });
      const reference =
        typeof result?.reference === "string" ? result.reference : null;
      router.push(
        reference ? `${listHref}/${encodeURIComponent(reference)}` : listHref,
      );
    },
    onError: (error) => op.settle(error),
  });

  const crumbs = [
    { label: "Rooms & Inventory", href: roomsHref },
    { label: "Room status & blocks", href: listHref },
    { label: "Block dates" },
  ];

  if (impact.isPending) return <PageSpinner />;
  if (impact.error)
    return (
      <LoadError
        error={impact.error}
        onRetry={() => impact.refetch()}
        retrying={impact.isFetching}
      />
    );

  const result = impact.data;
  const typeName = offer.data ? offerName(offer.data) : "Room";
  const nights = nightCount(draft.startDate, draft.endDate);
  const conflicts = [...new Set([...result.conflicts, ...result.shortfalls])];
  const canSave =
    result.canClose || (privateUse && result.privateUseWouldOverride);
  const scope =
    result.rooms.length === 1
      ? `Room ${result.rooms[0].identifier} · ${typeName}`
      : `${result.roomCount} rooms · ${typeName}`;
  const bookedBy = new Map(
    result.bookedRooms.map((room) => [room.spaceId, room.references]),
  );

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb items={crumbs} />
      <header className="mt-2">
        <h1 className="text-heading font-bold text-ink">
          {canSave ? "Review block impact" : "Block cannot be saved"}
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Check commitments across every affected night before applying a new
          block.
        </p>
      </header>

      <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-brand-50 px-4 py-3">
        <Info
          className="mt-0.5 size-4 shrink-0 text-brand-600"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <div>
          <p className="text-[13px] font-semibold text-brand-700">{scope}</p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {stayRange(draft.startDate, draft.endDate)} · {nights}{" "}
            {nights === 1 ? "night" : "nights"} ·{" "}
            <OptionLabel
              group="maintenance.blockReasons"
              value={draft.reason}
            />
          </p>
        </div>
      </div>

      <section className={cn(cardClasses, "mt-5")}>
        <h2 className="text-lg font-bold text-ink">Room-by-room impact</h2>
        <p className="mt-0.5 text-[13px] text-ink-muted">
          {result.alreadyClosedCount
            ? `${result.alreadyClosedCount} of ${result.roomCount} rooms are already closed over these dates.`
            : `${result.roomCount} ${result.roomCount === 1 ? "room" : "rooms"} would be closed.`}
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-[13px]">
            <thead>
              <tr className="bg-canvas text-xs text-ink-muted">
                {columns.map((column, index) => (
                  <th
                    key={column}
                    scope="col"
                    className={cn(
                      "px-3 py-2.5 font-semibold",
                      index === 0 && "rounded-l-lg",
                      index === columns.length - 1 && "rounded-r-lg",
                    )}
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.rooms.map((room) => {
                const booked = bookedBy.get(room.spaceId) ?? [];
                return (
                  <tr
                    key={room.spaceId}
                    className="border-b border-line last:border-b-0"
                  >
                    <td className="px-3 py-4 font-semibold text-ink">
                      Room {room.identifier}
                    </td>
                    <td className="px-3 py-4 text-ink">
                      {spaceConditionLabel(room)}
                    </td>
                    <td className="px-3 py-4 text-ink">
                      {humanize(room.occupancy)}
                    </td>
                    <td className="px-3 py-4 text-ink">
                      {room.alreadyClosed ? "Yes" : "No"}
                    </td>
                    <td className="px-3 py-4 text-ink">
                      {booked.length ? booked.join(", ") : "—"}
                    </td>
                    <td className="px-3 py-4">
                      {booked.length ? (
                        <Pill tone="red">Conflict</Pill>
                      ) : (
                        <Pill tone="green">Fits</Pill>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {conflicts.length ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-danger/20 bg-[#fdecec] px-4 py-3"
          >
            <TriangleAlert
              className="mt-0.5 size-4 shrink-0 text-danger"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <ul className="flex flex-col gap-1">
              {conflicts.map((line) => (
                <li
                  key={line}
                  className="text-[13px] font-semibold text-danger"
                >
                  {line}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-success/20 bg-success-50 px-4 py-3">
            <CircleCheck
              className="mt-0.5 size-4 shrink-0 text-success"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <div>
              <p className="text-[13px] font-semibold text-success">
                No current capacity conflict
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                Availability will be checked again when you save.
              </p>
            </div>
          </div>
        )}
        {result.privateUseWouldOverride && !result.canClose ? (
          <label className="mt-4 flex items-center gap-2.5 text-[13px] font-semibold text-ink">
            <Checkbox
              checked={privateUse}
              onChange={(event) => setPrivateUse(event.target.checked)}
            />
            Record as owner or private use despite the conflicts
          </label>
        ) : null}
      </section>

      <section className={cn(cardClasses, "mt-5")}>
        <h2 className="text-lg font-bold text-ink">
          {canSave ? "Before saving" : "Next step"}
        </h2>
        <p className="mt-2 text-[13px] text-ink-muted">
          {canSave
            ? "Existing reservations and holds will not be moved or cancelled. The selected nights are reserved from sale immediately; physical restriction activates at the planned start."
            : `Change the room or dates, or review the existing reservations. Choosing another ${typeName} room does not fix a room-type capacity shortage. A valid active hold is also protected.`}
        </p>
        <FormAlert error={save.error} className="mt-4" />
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          {canSave ? (
            <>
              <button
                type="button"
                onClick={() => setEditing(true)}
                disabled={save.isPending}
                className={cn(outlineButton, buttonSize, "border-brand-500/50")}
              >
                Back
              </button>
              {workspace.can("maintenance.write") ? (
                <button
                  type="button"
                  onClick={() => save.mutate()}
                  disabled={save.isPending}
                  aria-busy={save.isPending || undefined}
                  className={cn(primaryButton, buttonSize)}
                >
                  {save.isPending ? (
                    <LoaderCircle
                      className="size-4 animate-spin"
                      aria-label="Loading"
                    />
                  ) : (
                    "Save block"
                  )}
                </button>
              ) : null}
            </>
          ) : (
            <>
              {workspace.can("reservations.read") ? (
                <Link
                  href={`/properties/${propertyId}/reservations`}
                  className={cn(
                    outlineButton,
                    buttonSize,
                    "border-brand-500/50",
                  )}
                >
                  Review reservations
                </Link>
              ) : null}
              <button
                type="button"
                onClick={() => setEditing(true)}
                className={cn(primaryButton, buttonSize)}
              >
                Edit block
              </button>
            </>
          )}
        </div>
      </section>

      {editing ? (
        <RestrictionBlockModal
          propertyId={propertyId}
          initialOfferId={draft.offerId}
          initialSpaceId={draft.spaceIds[0]}
          initialDraft={draft}
          onClose={() => setEditing(false)}
        />
      ) : null}
    </div>
  );
}
