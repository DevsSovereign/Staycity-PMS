"use client";

import { useId, useState } from "react";
import { Archive, ChevronRight, Lock, Pencil, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { Paged } from "@/components/ui/paged";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  inventoryApi,
  type Activity,
  type Offer,
  type Space,
  type SpaceChangePreview,
  type SpaceCondition,
} from "@/lib/api/inventory";
import { fieldError } from "@/lib/api/errors";
import { useOperationReference } from "@/lib/api/use-operation";
import {
  isOccupiedSpace,
  spaceOccupancyLabel,
  isRetiredSpace,
  itemText,
  offerName,
  useActivities,
  useAllSpaces,
  useInventoryRefresh,
  useOffer,
  useOffers,
  useSpace,
} from "@/lib/rooms/inventory";
import { compareRoomNames, dayLabel, nightSpan } from "@/lib/rooms/format";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { FormAlert } from "../ui/form-alert";
import { OptionSelect } from "../ui/option-select";
import { LoadError } from "../ui/load-error";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalFieldClasses,
  modalLabelClasses,
} from "../ui/modal";
import { PageSpinner } from "../ui/page-spinner";
import { SelectMenu } from "../ui/select-menu";
import { RestrictionBlockModal } from "./restriction-modals";
import { outlineButton, primaryButton } from "./room-parts";
import {
  ActivityDetailsModal,
  ActivityRow,
  Breadcrumb,
  BulletList,
  Note,
  Pill,
  SummaryRows,
  cardClasses,
  linkClasses,
} from "./type-parts";
import {
  ConditionPill,
  PageHeader,
  PageShell,
  offerWords,
  plural,
  unitHrefs,
  wordsFor,
} from "./unit-parts";

const occupancyOptions = [
  { value: "all", label: "All occupancy" },
  { value: "occupied", label: "Occupied" },
  { value: "vacant", label: "Vacant" },
];

const conditionOptions = [
  { value: "all", label: "All conditions" },
  { value: "READY", label: "Ready" },
  { value: "CLEAN", label: "Clean" },
  { value: "DIRTY", label: "Dirty" },
  { value: "NOT_ASSESSED", label: "Not assessed" },
];

const blockOptions = [
  { value: "all", label: "All blocks" },
  { value: "blocked", label: "Blocked" },
  { value: "none", label: "Not blocked" },
];

function isBlocked(space: Space) {
  return space.sellingState === "VACANT_BLOCKED" || Boolean(space.currentBlock);
}

export function relatedRecord(
  propertyId: string,
  space: Space,
  canViewStay: boolean,
) {
  const hrefs = unitHrefs(propertyId);
  if (isOccupiedSpace(space))
    return canViewStay
      ? {
          label: "View stay",
          href: space.currentStay?.reservationId
            ? `${hrefs.reservations}/${space.currentStay.reservationId}`
            : hrefs.reservations,
        }
      : null;
  if (isBlocked(space)) return { label: "View block", href: hrefs.blocks };
  return null;
}

function blockLabel(space: Space) {
  const block = space.currentBlock;
  if (!block) return isBlocked(space) ? "Blocked" : null;
  return block.reason || "Blocked";
}

function location(space: Space) {
  return space.building || space.locationNote || space.floor || "—";
}

export function UnitsTable({
  propertyId,
  units,
  offers,
  showType,
}: {
  propertyId: string;
  units: Space[];
  offers: Offer[];
  showType?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [occupancy, setOccupancy] = useState("all");
  const [condition, setCondition] = useState("all");
  const [block, setBlock] = useState("all");
  const { can } = useWorkspace();
  const hrefs = unitHrefs(propertyId);
  const typeName = (space: Space) => {
    const match = offers.find((offer) => offer.id === space.offerId);
    return match ? offerName(match) : (space.offer?.name ?? "—");
  };

  const rows = [...units]
    .sort((a, b) => compareRoomNames(a.identifier, b.identifier))
    .map((unit) => ({
      unit,
      occupied: isOccupiedSpace(unit),
      block: blockLabel(unit),
      related: relatedRecord(propertyId, unit, can("reservations.read")),
    }));
  const query = search.trim().toLowerCase();
  const visible = rows.filter(
    (row) =>
      (!query || row.unit.identifier.toLowerCase().includes(query)) &&
      (occupancy === "all" || (occupancy === "occupied") === row.occupied) &&
      (condition === "all" || row.unit.condition === condition) &&
      (block === "all" || (block === "blocked") === Boolean(row.block)),
  );
  const columns = [
    "Unit",
    ...(showType === false ? [] : ["Type"]),
    "Location",
    "Occupancy",
    "Last condition",
    "Current block",
    "Related record",
    "Action",
  ];

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <label className="flex h-9 w-full items-center gap-2 rounded-lg border border-line bg-surface px-3 transition-colors focus-within:border-brand-500 sm:w-[210px]">
          <Search
            className="size-4 shrink-0 text-ink-muted"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search unit identifier"
            aria-label="Search unit identifier"
            className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-muted [&::-webkit-search-cancel-button]:hidden"
          />
        </label>
        <SelectMenu
          label="Occupancy"
          value={occupancy}
          options={occupancyOptions}
          onChange={setOccupancy}
          className="w-full sm:w-[150px]"
        />
        <SelectMenu
          label="Condition"
          value={condition}
          options={conditionOptions}
          onChange={setCondition}
          className="w-full sm:w-[150px]"
        />
        <SelectMenu
          label="Block"
          value={block}
          options={blockOptions}
          onChange={setBlock}
          className="w-full sm:w-[130px]"
        />
      </div>

      <Paged
        rows={visible}
        resetKey={[query, occupancy, condition, block].join("|")}
        summary={(range) =>
          `Showing ${range} of ${plural(visible.length, "unit")}`
        }
      >
        {(pageRows) => (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-[13px]">
              <thead>
                <tr className="bg-canvas text-xs text-ink-muted">
                  {columns.map((column, index) => (
                    <th
                      key={column}
                      scope="col"
                      className={cn(
                        "px-3 py-2.5 font-semibold whitespace-nowrap",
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
                {pageRows.map(({ unit, occupied, block: active, related }) => (
                  <tr
                    key={unit.id}
                    className="border-b border-line last:border-b-0"
                  >
                    <td className="px-3 py-3 font-semibold text-ink">
                      {unit.identifier}
                    </td>
                    {showType === false ? null : (
                      <td className="px-3 py-3 text-ink">{typeName(unit)}</td>
                    )}
                    <td className="px-3 py-3 text-ink">{location(unit)}</td>
                    <td className="px-3 py-3">
                      <Pill tone={occupied ? "blue" : "gray"}>
                        {spaceOccupancyLabel(unit)}
                      </Pill>
                    </td>
                    <td className="px-3 py-3">
                      <ConditionPill
                        state={unit.condition}
                        label={unit.conditionLabel}
                      />
                    </td>
                    <td className="px-3 py-3 text-ink">
                      {active ? <Pill tone="red">{active}</Pill> : "None"}
                    </td>
                    <td className="px-3 py-3 text-ink">
                      {related ? (
                        <Link href={related.href} className={linkClasses}>
                          {related.label}
                          <ChevronRight
                            className="size-3.5"
                            aria-hidden="true"
                          />
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <Link href={hrefs.unit(unit.id)} className={linkClasses}>
                        View details
                        <ChevronRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))}
                {visible.length === 0 ? (
                  <tr>
                    <td
                      colSpan={columns.length}
                      className="px-3 py-10 text-center text-[13px] text-ink-muted"
                    >
                      {rows.length === 0
                        ? "No units are registered yet."
                        : "No units match your search or filters."}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}
      </Paged>
    </>
  );
}

export function EditUnitModal({
  unit,
  offerName: typeName,
  onClose,
}: {
  unit: Space;
  offerName: string;
  onClose: () => void;
}) {
  const id = useId();
  const workspace = useWorkspace();
  const refresh = useInventoryRefresh();
  const [identifier, setIdentifier] = useState(unit.identifier);
  const [floor, setFloor] = useState(unit.floor ?? "");
  const [building, setBuilding] = useState(unit.building ?? "");
  const [locationNote, setLocationNote] = useState(unit.locationNote ?? "");
  const [note, setNote] = useState(unit.internalNotes ?? "");

  const save = useMutation({
    mutationFn: () =>
      inventoryApi.updateSpace(workspace.propertyId, unit.id, {
        identifier: identifier.trim(),
        floor: floor.trim(),
        building: building.trim(),
        locationNote: locationNote.trim(),
        internalNotes: note.trim(),
      }),
    onSuccess: async () => {
      await refresh();
      toast({
        title: "Unit details saved",
        description: `${identifier.trim()} internal details were updated.`,
      });
      onClose();
    },
  });

  const field = (
    key: string,
    label: string,
    value: string,
    set: (value: string) => void,
    required = false,
  ) => {
    const message = fieldError(save.error, key);
    return (
      <div>
        <label htmlFor={`${id}-${key}`} className={modalLabelClasses}>
          {label} {required ? <span className="text-danger">*</span> : null}
        </label>
        <input
          id={`${id}-${key}`}
          value={value}
          required={required}
          aria-invalid={Boolean(message)}
          onChange={(event) => set(event.target.value)}
          className={cn(modalFieldClasses, "aria-invalid:border-danger")}
        />
        {message ? <p className="mt-1 text-xs text-danger">{message}</p> : null}
      </div>
    );
  };

  return (
    <Modal
      onClose={onClose}
      busy={save.isPending}
      size="md"
      title="Edit unit details"
      description="Update internal operational details for this physical unit."
    >
      <div className="flex flex-col gap-4 border-t border-line pt-4">
        <Note tone="info" title={`UNIT ${unit.identifier} · ${typeName}`}>
          Use the unit editor to update the public listing, including photos and
          amenities.
        </Note>
        <FormAlert error={save.error} />
        {field(
          "identifier",
          "Unit identifier",
          identifier,
          setIdentifier,
          true,
        )}
        {field("floor", "Floor (optional)", floor, setFloor)}
        {field("building", "Building (optional)", building, setBuilding)}
        {field(
          "locationNote",
          "Location (optional)",
          locationNote,
          setLocationNote,
        )}
        {field("internalNotes", "Internal note (optional)", note, setNote)}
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
          onClick={() => save.mutate()}
          pending={save.isPending}
          disabled={!identifier.trim()}
        >
          Save changes
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

function PreviewList({ title, items }: { title: string; items: unknown[] }) {
  const lines = items.map(itemText).filter(Boolean);
  if (!lines.length) return null;
  return (
    <div className="mt-3">
      <p className="text-[13px] font-semibold text-ink">{title}</p>
      <BulletList items={lines} />
    </div>
  );
}

export function RetireUnitModal({
  unit,
  onClose,
  onRetired,
}: {
  unit: Space;
  onClose: () => void;
  onRetired: () => void;
}) {
  const id = useId();
  const workspace = useWorkspace();
  const refresh = useInventoryRefresh();
  const op = useOperationReference("OP-SPACE-RETIRE");
  const [reason, setReason] = useState("");
  const [preview, setPreview] = useState<SpaceChangePreview | null>(null);

  const check = useMutation({
    mutationFn: () =>
      inventoryApi.previewRetirement(workspace.propertyId, unit.id),
    onSuccess: setPreview,
  });

  const retire = useMutation({
    mutationFn: () =>
      inventoryApi.retireSpace(workspace.propertyId, unit.id, {
        reason: reason.trim(),
        operationReference: op.current(),
      }),
    onSuccess: async () => {
      op.settle();
      await refresh();
      toast({
        title: "Unit retired",
        description: `${unit.identifier} no longer takes new bookings.`,
      });
      onRetired();
    },
    onError: (error) => op.settle(error),
  });

  return (
    <Modal
      onClose={onClose}
      busy={check.isPending || retire.isPending}
      size="md"
      title={`Retire unit ${unit.identifier}`}
      description="Retirement is permanent and removes the unit from future sale."
    >
      <div className="flex flex-col gap-3 border-t border-line pt-4">
        <FormAlert error={retire.error ?? check.error} />
        {preview ? (
          <>
            <PreviewList title="Commitments" items={preview.commitments} />
            <PreviewList title="Blockers" items={preview.blockers} />
            {preview.canProceed ? (
              <div>
                <label htmlFor={`${id}-reason`} className={modalLabelClasses}>
                  Reason <span className="text-danger">*</span>
                </label>
                <OptionSelect
                  group="inventory.spaceRetirementReasons"
                  id={`${id}-reason`}
                  value={reason}
                  required
                  aria-invalid={Boolean(fieldError(retire.error, "reason"))}
                  onChange={setReason}
                  placeholder="Select a reason"
                  className={cn(
                    modalFieldClasses,
                    "aria-invalid:border-danger",
                  )}
                />
                {fieldError(retire.error, "reason") ? (
                  <p className="mt-1 text-xs text-danger">
                    {fieldError(retire.error, "reason")}
                  </p>
                ) : null}
              </div>
            ) : null}
          </>
        ) : null}
      </div>
      <ModalFooter>
        <ModalButton
          tone="secondary"
          onClick={onClose}
          disabled={retire.isPending}
        >
          Cancel
        </ModalButton>
        {preview?.canProceed ? (
          <ModalButton
            tone="danger"
            onClick={() => retire.mutate()}
            pending={retire.isPending}
            disabled={!reason.trim()}
          >
            Retire unit
          </ModalButton>
        ) : (
          <ModalButton
            onClick={() => check.mutate()}
            pending={check.isPending}
            disabled={Boolean(preview)}
          >
            Check impact
          </ModalButton>
        )}
      </ModalFooter>
    </Modal>
  );
}

function UnitHistory({ unitId }: { unitId: string }) {
  const activities = useActivities({
    relatedRecordType: "SPACE",
    relatedRecordId: unitId,
  });
  const [open, setOpen] = useState<Activity | null>(null);
  return (
    <section className={cn(cardClasses, "mt-4")}>
      <h2 className="text-lg font-bold text-ink">Unit history</h2>
      {activities.error ? (
        <LoadError
          error={activities.error}
          onRetry={() => activities.refetch()}
          retrying={activities.isFetching}
          className="py-10"
        />
      ) : !activities.data ? (
        <PageSpinner />
      ) : activities.data.items.length ? (
        <ul className="mt-2 divide-y divide-line">
          {activities.data.items.map((activity) => (
            <ActivityRow
              key={activity.id}
              activity={activity}
              onOpen={() => setOpen(activity)}
            />
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-[13px] text-ink-muted">
          No activity has been recorded for this unit yet.
        </p>
      )}
      {open ? (
        <ActivityDetailsModal activity={open} onClose={() => setOpen(null)} />
      ) : null}
    </section>
  );
}

export function UnitRecord({
  propertyId,
  unitId,
}: {
  propertyId: string;
  unitId: string;
}) {
  const space = useSpace(unitId);
  const offer = useOffer(space.data?.offerId ?? "");
  const failed = space.error ?? offer.error;
  if (failed)
    return (
      <LoadError
        error={failed}
        onRetry={() => (space.error ? space.refetch() : offer.refetch())}
        retrying={space.isFetching || offer.isFetching}
      />
    );
  if (!space.data || !offer.data) return <PageSpinner />;
  return (
    <RecordView propertyId={propertyId} unit={space.data} offer={offer.data} />
  );
}

function RecordView({
  propertyId,
  unit,
  offer,
}: {
  propertyId: string;
  unit: Space;
  offer: Offer;
}) {
  const router = useRouter();
  const { can } = useWorkspace();
  const [modal, setModal] = useState<"edit" | "block" | "retire" | null>(null);
  const hrefs = unitHrefs(propertyId);
  const name = offerName(offer);
  const words = offerWords[offer.kind];
  const occupied = isOccupiedSpace(unit);
  const block = unit.currentBlock;
  const blocked = blockLabel(unit);
  const retired = isRetiredSpace(unit);
  const related = relatedRecord(propertyId, unit, can("reservations.read"));
  const place = [name, location(unit) === "—" ? null : location(unit)]
    .filter(Boolean)
    .join(" · ");
  const canWrite = can("inventory.write") && !retired;
  const canBlock = can("maintenance.write") && !retired;

  return (
    <PageShell>
      <Breadcrumb
        items={[
          { label: "Rooms & Inventory", href: hrefs.rooms },
          { label: words.many, href: hrefs.offers },
          { label: name, href: hrefs.offer(offer.id) },
          { label: `Unit ${unit.identifier}` },
        ]}
      />
      <PageHeader
        title={`Unit ${unit.identifier}`}
        description={`${place} · Physical unit record`}
        action={
          canWrite || canBlock ? (
            <div className="flex flex-wrap items-center gap-2.5">
              {canBlock ? (
                <button
                  type="button"
                  onClick={() => setModal("block")}
                  className={cn(
                    outlineButton,
                    "h-10 border-line-strong px-4 text-[13px]",
                  )}
                >
                  <Lock className="size-4" aria-hidden="true" />
                  Block dates
                </button>
              ) : null}
              {canWrite ? (
                <>
                  <button
                    type="button"
                    onClick={() => setModal("retire")}
                    className={cn(
                      outlineButton,
                      "h-10 border-line-strong px-4 text-[13px]",
                    )}
                  >
                    <Archive className="size-4" aria-hidden="true" />
                    Retire unit
                  </button>
                  <button
                    type="button"
                    onClick={() => setModal("edit")}
                    className={cn(primaryButton, "h-10 px-4 text-[13px]")}
                  >
                    <Pencil className="size-4" aria-hidden="true" />
                    Edit unit details
                  </button>
                </>
              ) : null}
            </div>
          ) : null
        }
      />

      <section
        className={cn(
          cardClasses,
          "mt-5 flex flex-wrap items-center justify-between gap-3",
        )}
      >
        <div>
          <p className="text-base font-bold text-ink">Unit {unit.identifier}</p>
          <p className="mt-0.5 text-xs text-ink-muted">{words.one}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {retired ? <Pill tone="gray">Retired</Pill> : null}
          <Pill tone={occupied ? "blue" : "gray"}>
            {spaceOccupancyLabel(unit)}
          </Pill>
          {blocked ? (
            <Pill tone="red">{blocked}</Pill>
          ) : (
            <ConditionPill
              state={unit.condition as SpaceCondition}
              label={unit.conditionLabel}
            />
          )}
        </div>
      </section>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Unit information</h2>
          <SummaryRows
            className="mt-2"
            rows={[
              { label: "Internal identifier", value: unit.identifier },
              { label: words.one, value: name },
              { label: "Floor", value: unit.floor || "—" },
              { label: "Building", value: unit.building || "—" },
              { label: "Location", value: unit.locationNote || "—" },
              { label: "Internal note", value: unit.internalNotes || "—" },
            ]}
          />
        </section>
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Operational status</h2>
          <SummaryRows
            className="mt-2"
            rows={[
              {
                label: "Occupancy",
                value: (
                  <Pill tone={occupied ? "blue" : "gray"}>
                    {spaceOccupancyLabel(unit)}
                  </Pill>
                ),
              },
              ...(unit.currentStay
                ? [
                    {
                      label: "Current stay",
                      value: [
                        unit.currentStay.guestName,
                        unit.currentStay.reference,
                        `${dayLabel(unit.currentStay.checkInDate)} – ${dayLabel(unit.currentStay.checkOutDate)}`,
                      ]
                        .filter(Boolean)
                        .join(" · "),
                    },
                  ]
                : []),
              {
                label: "Last condition",
                value: (
                  <ConditionPill
                    state={unit.condition as SpaceCondition}
                    label={unit.conditionLabel}
                  />
                ),
              },
              {
                label: "Current block",
                value: block
                  ? `${block.reason} · ${
                      block.expectedEndDate
                        ? nightSpan(block.startDate, block.expectedEndDate)
                        : `From ${dayLabel(block.startDate)}`
                    }`
                  : (blocked ?? "None"),
              },
              {
                label: "Inventory state",
                value: retired ? (
                  <Pill tone="gray">Retired</Pill>
                ) : (
                  <Pill tone="blue">Registered</Pill>
                ),
              },
            ]}
          />
          {related ? (
            <div className="mt-2 flex justify-end border-t border-line pt-3">
              <Link href={related.href} className={linkClasses}>
                {related.label}
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : null}
        </section>
      </div>

      <UnitHistory unitId={unit.id} />

      {modal === "edit" ? (
        <EditUnitModal
          unit={unit}
          offerName={name}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal === "block" ? (
        <RestrictionBlockModal
          propertyId={propertyId}
          initialSpaceId={unit.id}
          initialOfferId={unit.offerId}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal === "retire" ? (
        <RetireUnitModal
          unit={unit}
          onClose={() => setModal(null)}
          onRetired={() => {
            setModal(null);
            router.push(hrefs.offer(offer.id));
          }}
        />
      ) : null}
    </PageShell>
  );
}

export function PhysicalUnits({ propertyId }: { propertyId: string }) {
  const offers = useOffers();
  const hrefs = unitHrefs(propertyId);
  return (
    <PageShell>
      <Breadcrumb
        items={[
          { label: "Rooms & Inventory", href: hrefs.rooms },
          { label: "Physical units" },
        ]}
      />
      <UnitsSection propertyId={propertyId} offers={offers} />
    </PageShell>
  );
}

function UnitsSection({
  propertyId,
  offers,
}: {
  propertyId: string;
  offers: ReturnType<typeof useOffers>;
}) {
  const spaces = useAllSpaces();
  const failed = offers.error ?? spaces.error;
  if (failed)
    return (
      <LoadError
        error={failed}
        onRetry={() => {
          if (offers.error) offers.refetch();
          if (spaces.error) spaces.refetch();
        }}
        retrying={offers.isFetching || spaces.isFetching}
      />
    );
  if (!offers.data || !spaces.data) return <PageSpinner />;
  const pool = wordsFor(offers.data).one === "Unit type";
  return (
    <>
      <PageHeader
        title="Physical units"
        description={
          !pool
            ? "Each registered unit is sold under exactly one unit offer."
            : "Registered units that share each unit type's listing and capacity."
        }
      />
      <section className={cn(cardClasses, "mt-5")}>
        <h2 className="text-lg font-bold text-ink">Registered units</h2>
        <UnitsTable
          propertyId={propertyId}
          units={spaces.data}
          offers={offers.data}
        />
      </section>
      <Note
        tone="info"
        title={!pool ? "Exact physical unit" : "Pool allocation"}
        className="mt-4"
      >
        {!pool
          ? "A reservation keeps the exact unit it was booked for."
          : "Check capacity for the full stay at booking. Allocate a compatible Ready unit at check-in."}
      </Note>
    </>
  );
}
