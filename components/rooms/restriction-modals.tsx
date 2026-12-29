"use client";

import { useId, useState } from "react";
import { CircleCheck, Info } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  inventoryApi,
  type Block,
  type Offer,
  type Restriction,
  type SalesChannel,
  type Space,
} from "@/lib/api/inventory";
import { fieldError } from "@/lib/api/errors";
import { humanize } from "@/lib/api/labels";
import {
  compareRoomNames,
  nightCount,
  nightSpan,
  shiftDay,
} from "@/lib/rooms/format";
import {
  spaceConditionLabel,
  spaceOccupancyLabel,
  isRetiredOffer,
  isRetiredSpace,
  offerName,
  useAllSpaces,
  useInventoryRefresh,
  useOffers,
  useToday,
} from "@/lib/rooms/inventory";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { parseDateKey, toDateKey } from "@/lib/utils/dates";
import { DateField } from "../reservations/new/date-field";
import { Checkbox } from "../ui/checkbox";
import { FormAlert } from "../ui/form-alert";
import { OptionSelect } from "../ui/option-select";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalFieldClasses,
  modalLabelClasses,
} from "../ui/modal";
import { SelectMenu } from "../ui/select-menu";
import { focusRing } from "../maintenance/maintenance-parts";

const selectClasses = "[&>button]:h-10";

export type BlockStatusKey =
  "active" | "scheduled" | "end-due" | "ended" | "cancelled";

export const statusLabels: Record<BlockStatusKey, string> = {
  active: "Active",
  scheduled: "Scheduled",
  "end-due": "End due",
  ended: "Ended",
  cancelled: "Cancelled",
};

export const channelScopeLabels: Record<SalesChannel, string> = {
  BOTH: "All channels",
  DIRECT: "Direct only",
  MARKETPLACE: "Marketplace only",
};

export const channelNames: Record<SalesChannel, string> = {
  BOTH: "all-channel",
  DIRECT: "Direct",
  MARKETPLACE: "Marketplace",
};

export function blockStatus(
  block: Pick<Block, "status" | "startDate" | "expectedEndDate">,
  today: string | null,
): BlockStatusKey {
  if (block.status === "CANCELLED") return "cancelled";
  if (block.status === "RELEASED") return "ended";
  if (block.status === "SCHEDULED") return "scheduled";
  if (
    today &&
    block.expectedEndDate &&
    block.expectedEndDate.slice(0, 10) <= today
  )
    return "end-due";
  return "active";
}

export function restrictionStatus(
  restriction: Restriction,
  today: string | null,
): BlockStatusKey {
  if (restriction.liftedAt) return "ended";
  if (restriction.status) {
    const status = restriction.status.toUpperCase();
    if (status === "SCHEDULED") return "scheduled";
    if (status === "ACTIVE") return "active";
    if (status === "CANCELLED") return "cancelled";
    return "ended";
  }
  if (restriction.isActive === false) return "ended";
  if (!today) return "active";
  if (today < restriction.startDate.slice(0, 10)) return "scheduled";
  if (today >= restriction.endDate.slice(0, 10)) return "ended";
  return "active";
}

export function sourceLabel(source: string) {
  return source === "PROPERTY"
    ? "Rooms & Inventory"
    : source === "ADMINISTRATION"
      ? "StayCity Administration"
      : humanize(source);
}

export function useTypeNames() {
  const offers = useOffers();
  const names = new Map(
    (offers.data ?? []).map((offer) => [offer.id, offerName(offer)]),
  );
  return { offers, names };
}

export function blocksHref(propertyId: string) {
  return `/properties/${propertyId}/rooms/blocks`;
}

export type BlockDraftParams = {
  offerId: string;
  spaceIds: string[];
  startDate: string;
  endDate: string;
  reason: string;
  isPrivateUse: boolean;
};

export function reviewHref(propertyId: string, draft: BlockDraftParams) {
  const params = new URLSearchParams();
  params.set("offerId", draft.offerId);
  if (draft.spaceIds.length) params.set("spaceIds", draft.spaceIds.join(","));
  params.set("startDate", draft.startDate);
  params.set("endDate", draft.endDate);
  params.set("reason", draft.reason);
  if (draft.isPrivateUse) params.set("isPrivateUse", "1");
  return `${blocksHref(propertyId)}/review?${params.toString()}`;
}

function Required({ children }: { children: string }) {
  return (
    <p className={modalLabelClasses}>
      {children} <span className="text-danger">*</span>
    </p>
  );
}

function FieldMessage({ message }: { message?: string }) {
  return message ? <p className="mt-1 text-xs text-danger">{message}</p> : null;
}

function spaceLabel(space: Space) {
  const blocked = space.sellingState === "VACANT_BLOCKED";
  return `Room ${space.identifier} · ${spaceOccupancyLabel(space)} · ${spaceConditionLabel(space)}${blocked ? " · Blocked" : ""}`;
}

export function useBlockForm({
  initialSpaceId,
  initialOfferId,
  initialDraft,
}: {
  initialSpaceId?: string;
  initialOfferId?: string;
  initialDraft?: BlockDraftParams;
}) {
  const today = useToday() ?? toDateKey(new Date());
  const offers = useOffers();
  const spaces = useAllSpaces();
  const active = (spaces.data ?? []).filter((space) => !isRetiredSpace(space));
  const initialSpace = active.find((space) => space.id === initialSpaceId);
  const blockable = (offers.data ?? []).filter(
    (offer: Offer) =>
      !isRetiredOffer(offer) &&
      active.some((space) => space.offerId === offer.id),
  );
  const [chosenType, setTypeId] = useState<string | null>(null);
  const typeId =
    chosenType ??
    initialSpace?.offerId ??
    initialOfferId ??
    blockable[0]?.id ??
    "";
  const typeRooms = active
    .filter((space) => space.offerId === typeId)
    .sort((a, b) => compareRoomNames(a.identifier, b.identifier));
  const [scope, setScope] = useState<"specific" | "all">(
    initialDraft
      ? initialDraft.spaceIds.length
        ? "specific"
        : "all"
      : initialSpaceId || !initialOfferId
        ? "specific"
        : "all",
  );
  const [chosenRoom, setRoomId] = useState<string | null>(null);
  const roomId = chosenRoom ?? initialSpace?.id ?? "";
  const [from, setFrom] = useState<Date | null>(
    parseDateKey(initialDraft?.startDate ?? shiftDay(today, 1)),
  );
  const [until, setUntil] = useState<Date | null>(
    parseDateKey(initialDraft?.endDate ?? shiftDay(today, 2)),
  );
  const [reason, setReason] = useState(initialDraft?.reason ?? "");
  const [isPrivateUse, setPrivateUse] = useState(
    initialDraft?.isPrivateUse ?? false,
  );

  const type = blockable.find((item) => item.id === typeId);
  const room = typeRooms.find((item) => item.id === roomId);
  const fromKey = from ? toDateKey(from) : null;
  const untilKey = until ? toDateKey(until) : null;
  const nights =
    fromKey && untilKey && untilKey > fromKey
      ? nightCount(fromKey, untilKey)
      : 0;
  const ready = Boolean(
    type &&
    (scope === "all" || room) &&
    fromKey &&
    untilKey &&
    nights > 0 &&
    reason.trim(),
  );
  const draft: BlockDraftParams | null =
    ready && fromKey && untilKey
      ? {
          offerId: typeId,
          spaceIds: scope === "specific" && room ? [room.id] : [],
          startDate: fromKey,
          endDate: untilKey,
          reason: reason.trim(),
          isPrivateUse,
        }
      : null;
  const summary =
    draft && type
      ? `${
          scope === "all"
            ? `All ${typeRooms.length} rooms of ${offerName(type)}`
            : `Room ${room?.identifier}`
        } will be restricted for ${nights} ${nights === 1 ? "night" : "nights"} (${nightSpan(draft.startDate, draft.endDate)}).`
      : null;

  return {
    loading: offers.isPending || spaces.isPending,
    loadError: offers.error ?? spaces.error,
    retry: () => {
      offers.refetch();
      spaces.refetch();
    },
    blockable,
    typeId,
    setTypeId: (value: string) => {
      setTypeId(value);
      setRoomId("");
    },
    type,
    typeRooms,
    scope,
    setScope,
    roomId,
    setRoomId,
    from,
    setFrom,
    until,
    setUntil,
    reason,
    setReason,
    isPrivateUse,
    setPrivateUse,
    draft,
    summary,
  };
}

export type BlockForm = ReturnType<typeof useBlockForm>;

export function BlockFormFields({
  form,
  error,
}: {
  form: BlockForm;
  error?: unknown;
}) {
  const id = useId();
  if (form.loadError)
    return <FormAlert error={form.loadError} className="mt-1" />;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Required>Room type</Required>
          <SelectMenu
            floating
            label="Room type"
            value={form.typeId}
            placeholder="Select a room type"
            onChange={form.setTypeId}
            options={form.blockable.map((item) => ({
              value: item.id,
              label: offerName(item),
            }))}
            className={selectClasses}
          />
          <FieldMessage message={fieldError(error, "offerId")} />
        </div>
        <div>
          <Required>Applies to</Required>
          <SelectMenu
            floating
            label="Applies to"
            value={form.scope}
            onChange={(value) => form.setScope(value as "specific" | "all")}
            options={[
              { value: "specific", label: "Specific rooms" },
              {
                value: "all",
                label: form.type
                  ? `All rooms of ${offerName(form.type)}`
                  : "All rooms",
              },
            ]}
            className={selectClasses}
          />
        </div>
      </div>

      {form.scope === "specific" ? (
        <div>
          <Required>Select rooms</Required>
          <SelectMenu
            floating
            label="Select rooms"
            value={form.roomId}
            placeholder="Select a room"
            onChange={form.setRoomId}
            options={form.typeRooms.map((item) => ({
              value: item.id,
              label: spaceLabel(item),
            }))}
            className={selectClasses}
          />
          <FieldMessage message={fieldError(error, "spaceIds")} />
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <DateField
            label="First blocked night"
            required
            value={form.from}
            floating
            onChange={form.setFrom}
            className="sm:w-full"
          />
          <FieldMessage message={fieldError(error, "startDate")} />
        </div>
        <div>
          <DateField
            label="First night after block"
            required
            value={form.until}
            rangeStart={form.from}
            minDate={form.from}
            floating
            onChange={form.setUntil}
            className="sm:w-full"
          />
          <FieldMessage message={fieldError(error, "endDate")} />
        </div>
      </div>

      <div>
        <label htmlFor={`${id}-reason`} className={modalLabelClasses}>
          Reason <span className="text-danger">*</span>
        </label>
        <OptionSelect
          group="maintenance.blockReasons"
          id={`${id}-reason`}
          required
          value={form.reason}
          onChange={form.setReason}
          placeholder="Select a reason"
          className={modalFieldClasses}
        />
        <FieldMessage message={fieldError(error, "reason")} />
      </div>

      <label className="flex items-center gap-2.5 text-[13px] font-semibold text-ink">
        <Checkbox
          checked={form.isPrivateUse}
          onChange={(event) => form.setPrivateUse(event.target.checked)}
        />
        Owner or private use
      </label>

      {form.summary ? (
        <p className="flex items-start gap-2 rounded-lg bg-brand-50 px-3.5 py-3 text-xs text-brand-700">
          <Info
            className="mt-px size-4 shrink-0"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          {form.summary}
        </p>
      ) : null}
    </>
  );
}

export function RestrictionBlockModal({
  propertyId,
  initialSpaceId,
  initialOfferId,
  initialDraft,
  title = "Block dates",
  onClose,
}: {
  propertyId: string;
  initialSpaceId?: string;
  initialOfferId?: string;
  initialDraft?: BlockDraftParams;
  title?: string;
  onClose: () => void;
}) {
  const { can } = useWorkspace();
  const router = useRouter();
  const form = useBlockForm({ initialSpaceId, initialOfferId, initialDraft });

  const checkImpact = () => {
    if (!form.draft) return;
    onClose();
    router.push(reviewHref(propertyId, form.draft));
  };

  return (
    <Modal
      onClose={onClose}
      size="lg"
      title={title}
      description="Create an ordinary non-booking restriction for physical rooms."
    >
      <div className="flex flex-col gap-4 border-t border-line pt-4">
        <BlockFormFields form={form} />
        {can("maintenance.read") ? (
          <p className="text-xs text-ink-muted">
            For repairs, use{" "}
            <Link
              href={`/properties/${propertyId}/maintenance`}
              className={cn(
                "rounded font-semibold text-brand-600 hover:text-brand-700",
                focusRing,
              )}
            >
              Report maintenance issue
            </Link>{" "}
            instead.
          </p>
        ) : null}
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose}>
          Cancel
        </ModalButton>
        <ModalButton
          disabled={!form.draft || form.loading}
          onClick={checkImpact}
        >
          Check impact
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

const channelOptions = (Object.keys(channelScopeLabels) as SalesChannel[]).map(
  (value) => ({ value, label: channelScopeLabels[value] }),
);

export function saleImpact(channel: SalesChannel, typeName: string): string[] {
  const lines =
    channel === "BOTH"
      ? [`New bookings for ${typeName} will be paused on all channels.`]
      : [
          `New ${channelNames[channel]} bookings for ${typeName} will be paused.`,
          `${channel === "MARKETPLACE" ? "Direct" : "Marketplace"} bookings can continue, subject to availability.`,
        ];
  return [
    ...lines,
    "Confirmed reservations and valid holds are retained.",
    "Room occupancy, housekeeping and maintenance are unchanged.",
  ];
}

const allTypes = "__all__";

export function StopSellingModal({
  propertyId,
  initialOfferId,
  onClose,
}: {
  propertyId: string;
  initialOfferId?: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const workspace = useWorkspace();
  const refresh = useInventoryRefresh();
  const today = useToday() ?? toDateKey(new Date());
  const offers = useOffers();
  const types = (offers.data ?? []).filter((offer) => !isRetiredOffer(offer));
  const id = useId();
  const [chosenType, setTypeId] = useState<string | null>(null);
  const typeId = chosenType ?? initialOfferId ?? types[0]?.id ?? allTypes;
  const [channel, setChannel] = useState<SalesChannel>("MARKETPLACE");
  const [from, setFrom] = useState<Date | null>(parseDateKey(today));
  const [until, setUntil] = useState<Date | null>(
    parseDateKey(shiftDay(today, 2)),
  );
  const [reason, setReason] = useState("");

  const type = types.find((item) => item.id === typeId);
  const typeName = type ? offerName(type) : "every room type";
  const fromKey = from ? toDateKey(from) : null;
  const untilKey = until ? toDateKey(until) : null;
  const nights =
    fromKey && untilKey && untilKey > fromKey
      ? nightCount(fromKey, untilKey)
      : 0;

  const save = useMutation({
    mutationFn: () =>
      inventoryApi.pauseSelling(workspace.propertyId, {
        offerId: type?.id,
        channel,
        startDate: fromKey ?? "",
        endDate: untilKey ?? "",
        reason: reason.trim(),
      }),
    onSuccess: async (result) => {
      await refresh();
      toast({
        title: "Selling stopped",
        description: `New ${channelNames[channel]} sales are paused for ${typeName}.`,
        tone: "success",
      });
      onClose();
      const created = typeof result?.id === "string" ? result.id : null;
      router.push(
        created
          ? `${blocksHref(propertyId)}/${encodeURIComponent(created)}`
          : blocksHref(propertyId),
      );
    },
  });

  const ready = Boolean(fromKey && untilKey && nights > 0 && reason.trim());

  return (
    <Modal
      onClose={onClose}
      busy={save.isPending}
      size="lg"
      title="Stop selling"
      description="Temporarily stop new bookings for an approved accommodation offer."
    >
      <div className="flex flex-col gap-4 border-t border-line pt-4">
        {offers.error ? <FormAlert error={offers.error} /> : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Required>Room type</Required>
            <SelectMenu
              floating
              label="Room type"
              value={typeId}
              onChange={setTypeId}
              options={[
                ...types.map((item) => ({
                  value: item.id,
                  label: offerName(item),
                })),
                { value: allTypes, label: "All room types" },
              ]}
              className={selectClasses}
            />
            <FieldMessage message={fieldError(save.error, "offerId")} />
          </div>
          <div>
            <Required>Sales channel</Required>
            <SelectMenu
              floating
              label="Sales channel"
              value={channel}
              onChange={(value) => setChannel(value as SalesChannel)}
              options={channelOptions}
              className={selectClasses}
            />
            <FieldMessage message={fieldError(save.error, "channel")} />
          </div>
          <div>
            <DateField
              label="First restricted night"
              required
              value={from}
              floating
              onChange={setFrom}
              className="sm:w-full"
            />
            <FieldMessage message={fieldError(save.error, "startDate")} />
          </div>
          <div>
            <DateField
              label="First night after restriction"
              required
              value={until}
              rangeStart={from}
              minDate={from}
              floating
              onChange={setUntil}
              className="sm:w-full"
            />
            <FieldMessage message={fieldError(save.error, "endDate")} />
          </div>
        </div>
        <div>
          <label htmlFor={`${id}-reason`} className={modalLabelClasses}>
            Reason <span className="text-danger">*</span>
          </label>
          <OptionSelect
            group="inventory.sellingPauseReasons"
            id={`${id}-reason`}
            required
            value={reason}
            onChange={setReason}
            placeholder="Select a reason"
            className={modalFieldClasses}
          />
          <FieldMessage message={fieldError(save.error, "reason")} />
        </div>
        {fromKey && untilKey && nights > 0 ? (
          <div className="rounded-lg bg-canvas px-3.5 py-3">
            <p className="text-[13px] font-bold text-ink">
              Impact for {nightSpan(fromKey, untilKey)} · {nights}{" "}
              {nights === 1 ? "night" : "nights"}
            </p>
            <ul className="mt-1.5 flex flex-col gap-1">
              {saleImpact(channel, typeName).map((line) => (
                <li
                  key={line}
                  className="flex items-start gap-2 text-xs text-ink-muted"
                >
                  <CircleCheck
                    className="mt-px size-3.5 shrink-0 text-brand-600"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  {line}
                </li>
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
          disabled={!ready}
          onClick={() => save.mutate()}
        >
          Stop selling
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}
